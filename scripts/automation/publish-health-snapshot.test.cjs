'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'publish-health-snapshot.cjs'),'utf8');
const NOW=Date.parse('2026-12-08T23:00:00.000Z');
const LOCAL_TIME=NOW-1000;
const FIRST_SHA='a'.repeat(40), NEXT_SHA='b'.repeat(40), COMMIT_SHA='c'.repeat(40);
const endpoint='https://api.github.com/repos/example/site/contents/public/api/automation-health.json';
const dispatchEndpoint='https://api.github.com/repos/example/site/actions/workflows/static-deploy.yml/dispatches';
function snapshot(timestamp=LOCAL_TIME,status=200){
  return Buffer.from(JSON.stringify({timestamp:new Date(timestamp).toISOString(),routes:[{route:'/',status}]}));
}
function read(content=snapshot(NOW-120000),sha=FIRST_SHA,extra={}){
  return {method:'GET',status:200,json:{sha,encoding:'base64',content:content.toString('base64')},...extra};
}
function put(status=200,extra={}){
  return {method:'PUT',status,json:{commit:{sha:COMMIT_SHA}},...extra};
}
function dispatch(extra={}){
  return {method:'POST',status:204,...extra};
}
async function run(actions,options={}){
  const queue=[...actions],calls=[],stdout=[],stderr=[];
  let clock=NOW;
  const processMock={env:{GH_TOKEN:'offline-token',GITHUB_REF:'refs/heads/main',GITHUB_REPOSITORY:'example/site',...options.env}};
  const content=options.content||snapshot();
  const sandbox={
    Buffer,
    Date:class extends Date {static now(){return clock;}},
    AbortSignal:{timeout(milliseconds){assert.equal(milliseconds,30000);return undefined;}},
    process:processMock,
    console:{log(value){stdout.push(value);},error(value){stderr.push(value);}},
    require(name){
      assert.equal(name,'node:fs');
      return {readFileSync(file){assert.equal(file,'public/api/automation-health.json');return content;}};
    },
    async fetch(url,request={}){
      const method=request.method||'GET';
      calls.push({url,method,body:request.body&&JSON.parse(request.body)});
      const action=queue.shift();
      assert.ok(action,'Unexpected HTTP request: '+method);
      assert.equal(method,action.method);
      assert.equal(url,method==='GET'?endpoint+'?ref=main':method==='PUT'?endpoint:dispatchEndpoint);
      if(action.now!==undefined)clock=action.now;
      if(action.error)throw action.error;
      return {ok:action.status>=200&&action.status<300,status:action.status,
        async json(){if(action.jsonError)throw action.jsonError;return action.json;}};
    }
  };
  await vm.runInNewContext(source,sandbox,{filename:'publish-health-snapshot.cjs'});
  assert.equal(queue.length,0,'Every expected request must be made');
  return {calls,stdout,stderr,exitCode:processMock.exitCode||0};
}
function failed(result,methods,pattern){
  assert.equal(result.exitCode,1);
  assert.deepEqual(result.calls.map(call=>call.method),methods);
  assert.match(result.stderr.join('\n'),pattern);
}
test('publishes a fresh observation over an older snapshot and dispatches once',async()=>{
  const result=await run([read(),put(),dispatch()]);
  assert.equal(result.exitCode,0);
  assert.deepEqual(result.calls.map(call=>call.method),['GET','PUT','POST']);
  assert.equal(result.calls[1].body.sha,FIRST_SHA);
  assert.equal(result.calls[1].body.branch,'main');
  assert.equal(result.calls[1].body.content,snapshot().toString('base64'));
  assert.deepEqual(result.calls[2].body,{ref:'main',inputs:{note:'Measured health snapshot refresh'}});
});
for(const changed of [false,true]){
  test('recovers one explicit 409 with '+(changed?'an older changed':'the unchanged')+' remote snapshot',async()=>{
    const result=await run([read(),put(409),read(snapshot(changed?NOW-5000:NOW-120000),changed?NEXT_SHA:FIRST_SHA),put(),dispatch()]);
    assert.equal(result.exitCode,0);
    assert.deepEqual(result.calls.map(call=>call.method),['GET','PUT','GET','PUT','POST']);
    assert.equal(result.calls[3].body.sha,changed?NEXT_SHA:FIRST_SHA);
    assert.equal(result.calls[3].body.content,snapshot().toString('base64'));
  });
}
test('already published bytes skip the first write and retain one deployment request',async()=>{
  const result=await run([read(snapshot()),dispatch()]);
  assert.equal(result.exitCode,0);
  assert.deepEqual(result.calls.map(call=>call.method),['GET','POST']);
  assert.match(result.stdout.join('\n'),/already persisted/);
});
test('already published bytes after 409 skip the retry and retain one deployment request',async()=>{
  const result=await run([read(),put(409),read(snapshot(),NEXT_SHA),dispatch()]);
  assert.equal(result.exitCode,0);
  assert.deepEqual(result.calls.map(call=>call.method),['GET','PUT','GET','POST']);
});
for(const afterConflict of [false,true]){
  for(const newer of [false,true]){
    test((afterConflict?'after 409':'before first write')+' refuses '+(newer?'newer observations':'different bytes at the same timestamp'),async()=>{
      const remote=snapshot(newer?NOW:LOCAL_TIME,503);
      const prefix=afterConflict?[read(),put(409)]:[];
      const result=await run([...prefix,read(remote,NEXT_SHA)]);
      failed(result,afterConflict?['GET','PUT','GET']:['GET'],/newer or conflicting/);
    });
  }
}
test('a second explicit 409 fails without a third write or deployment',async()=>{
  const result=await run([read(),put(409),read(snapshot(NOW-5000),NEXT_SHA),put(409)]);
  failed(result,['GET','PUT','GET','PUT'],/409 after one safe retry/);
});
for(const status of [403,422,500,502]){
  test('HTTP '+status+' does not retry a write or dispatch',async()=>{
    failed(await run([read(),put(status)]),['GET','PUT'],/no retry after uncertain write/);
  });
}
test('a timed out write is not retried',async()=>{
  failed(await run([read(),put(200,{error:new Error('write timed out')})]),['GET','PUT'],/write timed out/);
});
test('an unreadable successful write response is not retried or dispatched',async()=>{
  failed(await run([read(),put(200,{jsonError:new SyntaxError('invalid response JSON')})]),['GET','PUT'],/invalid response JSON/);
});
test('a successful write without a commit SHA is not retried or dispatched',async()=>{
  failed(await run([read(),put(200,{json:{}})]),['GET','PUT'],/invalid commit response/);
});
for(const extra of [{status:502},{error:new Error('dispatch timed out')}]){
  test('failed deployment dispatch is never repeated: '+(extra.status||'timeout'),async()=>{
    failed(await run([read(),put(),dispatch(extra)]),['GET','PUT','POST'],/Publish dispatch: HTTP 502|dispatch timed out/);
  });
}
test('rechecks local freshness after the conflict read before a retry',async()=>{
  const result=await run([read(),put(409),read(snapshot(NOW-5000),NEXT_SHA,{now:LOCAL_TIME+600001})]);
  failed(result,['GET','PUT','GET'],/stale snapshot/);
});
test('the second write becoming uncertain still cannot trigger another retry',async()=>{
  failed(await run([read(),put(409),read(),put(502)]),['GET','PUT','GET','PUT'],/no retry after uncertain write/);
});
test('a failed read after 409 prevents another write and deployment',async()=>{
  failed(await run([read(),put(409),{method:'GET',status:500}]),['GET','PUT','GET'],/Read snapshot: HTTP 500/);
});
test('invalid remote measurements fail closed before mutation',async()=>{
  const invalids=[
    read(Buffer.from('not JSON')),
    read(Buffer.from(JSON.stringify({timestamp:'unknown',routes:[{}]}))),
    read(Buffer.from(JSON.stringify({timestamp:new Date(NOW-5000).toISOString(),routes:[]}))),
    {method:'GET',status:200,json:{sha:FIRST_SHA,encoding:'base64',content:'***'}},
    {method:'GET',status:200,json:{sha:'not-a-sha',encoding:'base64',content:snapshot().toString('base64')}},
    {method:'GET',status:200,json:{sha:FIRST_SHA,encoding:'none',content:''}}
  ];
  for(const action of invalids){
    const result=await run([action]);
    assert.equal(result.exitCode,1);
    assert.deepEqual(result.calls.map(call=>call.method),['GET']);
  }
});

test('a slow successful write crossing the freshness limit prevents dispatch',async()=>{
  failed(await run([read(),put(200,{now:LOCAL_TIME+600001})]),['GET','PUT'],/stale snapshot/);
});
test('missing token and non-main branch cannot read, write or dispatch',async()=>{
  failed(await run([],{env:{GH_TOKEN:''}}),[],/Missing GitHub token/);
  failed(await run([],{env:{GITHUB_REF:'refs/heads/topic'}}),[],/requires main/);
});
test('stale, future and unmeasured local snapshots cannot publish',async()=>{
  for(const content of [snapshot(NOW-600001),snapshot(NOW+1),
    Buffer.from(JSON.stringify({timestamp:new Date(LOCAL_TIME).toISOString(),routes:[]})),
    Buffer.from(JSON.stringify({timestamp:'invalid',routes:[{}]}))]){
    failed(await run([],{content}),[],/unmeasured or stale snapshot/);
  }
});
