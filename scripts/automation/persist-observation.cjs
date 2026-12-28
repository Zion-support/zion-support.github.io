'use strict';
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const transient=status=>[429,500,502,503,504].includes(status);
const pause=attempt=>new Promise(resolve=>setTimeout(resolve,1000*2**attempt));
const allowed=new Set(['automation/reports/incident-suppression-registry-latest.json','automation/reports/autonomous-opportunity-radar-latest.json','automation/reports/autonomous-idea-guarded-cycle-latest.json']);
async function main(){
  const file=process.argv[2];
  if(!allowed.has(file))throw new Error('Report path is not allowed');
  if(process.env.GITHUB_REF!=='refs/heads/main')throw new Error('Report persistence requires main');
  const token=process.env.GH_TOKEN||process.env.GITHUB_TOKEN;
  if(!token)throw new Error('Missing GitHub token');
  const content=fs.readFileSync(file), report=JSON.parse(content);
  const age=Date.now()-Date.parse(report.generatedAt||report.executedAt);
  if(!Number.isFinite(age)||age<0||age>600000)throw new Error('Refusing to persist a stale report');
  const endpoint=`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/contents/${file}`;
  const headers={'Accept':'application/vnd.github+json','Authorization':`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'Zion-observations'};
  const desiredSha=createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex');
  const fresh=()=>{const age=Date.now()-Date.parse(report.generatedAt||report.executedAt);if(!Number.isFinite(age)||age<0||age>600000)throw new Error('Refusing to persist a stale report');};
  const read=async()=>{
    let response;
    try{response=await fetch(endpoint+'?ref=main',{headers,signal:AbortSignal.timeout(30000)});}
    catch{const error=new Error('Read report: network request failed');error.transient=true;throw error;}
    if(!response.ok&&response.status!==404){const error=new Error(`Read report: HTTP ${response.status}`);error.transient=transient(response.status);throw error;}
    return response.ok?await response.json():{};
  };
  const same=existing=>existing.sha===desiredSha;
  const observed=()=>console.log(`Report already persisted: ${file}`);
  let uncertain=null,lastError;
  for(let attempt=0;attempt<3;attempt++){
    fresh();
    let existing;
    try{existing=await read();}
    catch(error){if(error.transient&&attempt<2){await pause(attempt);continue;}throw error;}
    if(same(existing)){observed();return;}
    if(uncertain&&(existing.sha||null)!==uncertain.sha)throw new Error('Ambiguous persistence: remote report changed; refusing to overwrite');
    uncertain=null;
    fresh();
    let result;
    try{result=await fetch(endpoint,{method:'PUT',headers,signal:AbortSignal.timeout(30000),body:JSON.stringify({message:`chore(reports): refresh ${file.split('/').at(-1)}`,branch:'main',sha:existing.sha,content:content.toString('base64')})});}
    catch{lastError=new Error('Persist report: network request failed');uncertain={sha:existing.sha||null};}
    if(result){
      if(result.ok){console.log(`Persisted ${file}: ${(await result.json()).commit.sha}`);return;}
      lastError=new Error(`Persist report: HTTP ${result.status}`);
      if(transient(result.status))uncertain={sha:existing.sha||null};
      else if(result.status!==409)throw lastError;
    }
    if(attempt<2){await pause(attempt);continue;}
    if(uncertain){
      await pause(attempt);
      const reconciled=await read();
      if(same(reconciled)){observed();return;}
      if((reconciled.sha||null)!==uncertain.sha)throw new Error('Ambiguous persistence: remote report changed; refusing to overwrite');
    }
    throw lastError;
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
