'use strict';
// Persist only the freshly measured public snapshot, with optimistic concurrency.
const fs = require('node:fs');
const relative = 'public/api/automation-health.json';
function assertFresh(timestamp){
  const age=Date.now()-timestamp;
  if(!Number.isFinite(age)||age<0||age>600000)throw new Error('Refusing to publish an unmeasured or stale snapshot');
}
function alreadyPublished(existing,content,timestamp){
  if(!existing||!/^[a-f0-9]{40}$/i.test(existing.sha)||existing.encoding!=='base64'||typeof existing.content!=='string')throw new Error('Read snapshot: invalid content metadata');
  const encoded=existing.content.replace(/\s/g,'');
  const remote=Buffer.from(encoded,'base64');
  if(remote.toString('base64')!==encoded)throw new Error('Read snapshot: invalid base64 content');
  if(remote.equals(content))return true;
  const snapshot=JSON.parse(remote.toString('utf8'));
  const remoteTimestamp=Date.parse(snapshot.timestamp);
  if(!Array.isArray(snapshot.routes)||snapshot.routes.length===0||!Number.isFinite(remoteTimestamp))throw new Error('Read snapshot: invalid remote measurement');
  if(remoteTimestamp>=timestamp)throw new Error('Refusing to overwrite a newer or conflicting remote snapshot');
  return false;
}
async function main(){
  const token=process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if(!token)throw new Error('Missing GitHub token');
  if(process.env.GITHUB_REF!=='refs/heads/main')throw new Error('Snapshot publication requires main');
  const repo=process.env.GITHUB_REPOSITORY;
  const headers={'Accept':'application/vnd.github+json','Authorization':`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'Zion-health-snapshot'};
  const endpoint=`https://api.github.com/repos/${repo}/contents/${relative}`;
  const content=fs.readFileSync(relative);
  const snapshot=JSON.parse(content);
  const timestamp=Date.parse(snapshot.timestamp);
  if(!Array.isArray(snapshot.routes)||snapshot.routes.length===0)throw new Error('Refusing to publish an unmeasured or stale snapshot');
  assertFresh(timestamp);
  for(let attempt=0;attempt<2;attempt++){
    const current=await fetch(endpoint+'?ref=main',{headers,signal:AbortSignal.timeout(30000)});
    if(!current.ok)throw new Error(`Read snapshot: HTTP ${current.status}`);
    const existing=await current.json();
    assertFresh(timestamp);
    if(alreadyPublished(existing,content,timestamp)){
      console.log(`Snapshot already persisted: ${existing.sha}`);
      break;
    }
    const update=await fetch(endpoint,{method:'PUT',headers,signal:AbortSignal.timeout(30000),body:JSON.stringify({message:'chore(health): refresh measured production snapshot',branch:'main',sha:existing.sha,content:content.toString('base64')})});
    // Only an explicit conflict permits one fresh read and one additional write.
    if(update.status===409){
      if(attempt===0)continue;
      throw new Error('Update snapshot: HTTP 409 after one safe retry');
    }
    if(!update.ok)throw new Error(`Update snapshot: HTTP ${update.status}; no retry after uncertain write`);
    const result=await update.json();
    if(!/^[a-f0-9]{40}$/i.test(result?.commit?.sha))throw new Error('Update snapshot: invalid commit response; no retry after uncertain write');
    console.log(`Persisted snapshot: ${result.commit.sha}`);
    break;
  }
  assertFresh(timestamp);
  const dispatch=await fetch(`https://api.github.com/repos/${repo}/actions/workflows/static-deploy.yml/dispatches`,{method:'POST',headers,signal:AbortSignal.timeout(30000),body:JSON.stringify({ref:'main',inputs:{note:'Measured health snapshot refresh'}})});
  if(!dispatch.ok)throw new Error(`Publish dispatch: HTTP ${dispatch.status}; saved snapshot requires deployment`);
  console.log('Production deployment requested; deployed freshness is verified separately.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
