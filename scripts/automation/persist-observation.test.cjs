 'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const crypto=require('node:crypto');
const source=fs.readFileSync(require('node:path').join(__dirname,'persist-observation.cjs'),'utf8');
const reportPath='automation/reports/autonomous-opportunity-radar-latest.json';
const now=Date.parse('2026-12-07T17:20:00Z');
const bytes=Buffer.from(JSON.stringify({generatedAt:new Date(now).toISOString(),value:'synthetic fixture'}));
const target=crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+String.fromCharCode(0))).update(bytes).digest('hex');
async function run(queue,options={}){
 const calls=[],errors=[],messages=[],delays=[];let clock=now;
 const proc={argv:['node','persist-observation.cjs',options.path||reportPath],env:{GH_TOKEN:'unit-test-token',GITHUB_REF:'refs/heads/main',GITHUB_REPOSITORY:'Zion-support/zion-support.github.io',...options.env},exitCode:0};
 class Clock extends Date{static now(){return clock;}}
 const context={Buffer,Date:Clock,AbortSignal,process:proc,console:{log:x=>messages.push(x),error:x=>messages.push(x)},setTimeout:fn=>{delays.push(true);fn();},require:name=>{if(name==='node:crypto')return crypto;if(name==='node:fs')return{readFileSync:()=>options.bytes||bytes};throw new Error('Unexpected module');},fetch:async(url,opts)=>{
  const method=opts.method||'GET';const s=queue.shift();calls.push({method,body:opts.body&&JSON.parse(opts.body)});
  if(!s||s.method!==method){errors.push('Unexpected request '+method);throw new Error('Unexpected request');}
  if(options.ageOnPut&&method==='PUT')clock=now+600001;
  if(s.throw)throw new Error('synthetic transport failure');
  const status=s.status||200;return{status,ok:status>=200&&status<300,json:async()=>method==='GET'?{sha:s.sha==='target'?target:s.sha}:{commit:{sha:'synthetic-commit'}}};
 }};
 await vm.runInNewContext(source,context,{timeout:1000});assert.deepEqual(errors,[]);assert.equal(queue.length,0);assert(!messages.join(' ').includes('unit-test-token'));return{calls,code:proc.exitCode,messages,delays};
}
const G=(sha='old',status=200)=>({method:'GET',sha,status});const P=(status=201)=>({method:'PUT',status});
const cases=[
 ['normal write',[G(),P()],0,1],
 ['already persisted needs no write',[G('target')],0,0],
 ['502 not applied retries after reread',[G(),P(502),G(),P()],0,2],
 ['502 applied is reconciled without second write',[G(),P(502),G('target')],0,1],
 ['timeout not applied retries safely',[G(),{method:'PUT',throw:true},G(),P()],0,2],
 ['timeout applied is reconciled',[G(),{method:'PUT',throw:true},G('target')],0,1],
 ['409 preserves explicit conflict retry',[G(),P(409),G('new'),P()],0,2],
 ['PUT403 fails closed',[G(),P(403)],1,1],
 ['GET403 is not retried',[G('old',403)],1,0],
 ['GET502 is retried',[G('old',502),G(),P()],0,1],
 ['transient GET transport failure is retried',[{method:'GET',throw:true},G(),P()],0,1],
 ['three writes maximum with final read reconciliation',[G(),P(502),G(),P(502),G(),P(502),G()],1,3],
 ['final uncertain write can be recognized as committed',[G(),P(502),G(),P(502),G(),P(502),G('target')],0,3],
 ['ambiguous write must not overwrite a changed report',[G(),P(502),G('unexpected-newer')],1,1],
 ['404 permits original create semantics',[G(undefined,404),P()],0,1],
 ['read retries are bounded',[G('old',502),G('old',503),G('old',504)],1,0]
];
for(const[name,q,code,writes]of cases)test(name,async()=>{const r=await run(q);assert.equal(r.code,code);assert.equal(r.calls.filter(c=>c.method==='PUT').length,writes);for(const c of r.calls.filter(c=>c.method==='PUT')){assert.equal(c.body.branch,'main');assert.equal(c.body.content,bytes.toString('base64'));}});
test('unapproved report is refused',async()=>{const r=await run([],{path:'secrets.json'});assert.equal(r.code,1);});
test('non-main is refused',async()=>{const r=await run([],{env:{GITHUB_REF:'refs/heads/topic'}});assert.equal(r.code,1);});
test('missing token is refused',async()=>{const r=await run([],{env:{GH_TOKEN:'',GITHUB_TOKEN:''}});assert.equal(r.code,1);});
test('stale report is refused',async()=>{const r=await run([],{bytes:Buffer.from(JSON.stringify({generatedAt:new Date(now-600001).toISOString()}))});assert.equal(r.code,1);});
test('future report is refused',async()=>{const r=await run([],{bytes:Buffer.from(JSON.stringify({generatedAt:new Date(now+1000).toISOString()}))});assert.equal(r.code,1);});
test('report freshness is rechecked before retry writes',async()=>{const r=await run([G(),P(502)],{ageOnPut:true});assert.equal(r.code,1);assert.equal(r.calls.filter(c=>c.method==='PUT').length,1);});
