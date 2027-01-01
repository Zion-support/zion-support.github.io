'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),cp=require('node:child_process'),moduleApi=require('node:module');
const SAMPLE_INTERVAL_MS = 15000;
const CHILD_TIMEOUT_MS = 2000;
async function main(){
 const load=moduleApi._load,ext=moduleApi._extensions['.js'];const before=Object.fromEntries(['SIGTERM','SIGINT','uncaughtException','unhandledRejection','exit'].map(k=>[k,process.listenerCount(k)]));
 const observer=require('./observe-next-build-memory.cjs');
 assert.equal(moduleApi._load,load);assert.equal(moduleApi._extensions['.js'],ext);for(const k in before){assert.equal(process.listenerCount(k),before[k]);}
 const records=[];let callback,unref=0;const sentinel={unref(){unref++;}};const runtime={pid:7,memoryUsage:()=>({rss:10,heapUsed:5,heapTotal:8,external:1,arrayBuffers:0})};
 assert.equal(observer.startSampler({runtime,write:r=>records.push(r),now:()=>100,every:(cb,ms)=>{assert.equal(ms,SAMPLE_INTERVAL_MS);callback=cb;return sentinel;}}),sentinel);assert.equal(unref,1);callback();assert.equal(records.length,2);assert.deepEqual(Object.keys(records[0]).sort(),['phase','pid','elapsedMs','rssBytes','heapUsedBytes','heapTotalBytes','externalBytes','arrayBuffersBytes'].sort());assert.equal(records[0].phase,'start');assert.equal(records[1].phase,'sample');
 observer.startSampler({runtime,write:()=>{throw new Error('synthetic');},every:()=>sentinel});
 observer.startSampler({runtime:{pid:7,memoryUsage(){throw new Error('synthetic');}},every:()=>sentinel});
 const token={},failure=new Error('sentinel');const receiver={};let argsSeen,nextSpan;
 class FakeSpan {
   traceChild(...args){receiver.value=this;argsSeen=args;if(args[0]==='throw-child'){throw failure;}return nextSpan;}
   stop(...args){receiver.value=this;argsSeen=args;if(args[0]==='throw-stop'){throw failure;}return token;}
   traceAsyncFn(fn){return fn();}
 }
 const fakeRoot=new FakeSpan();const events=[];const originalChild=FakeSpan.prototype.traceChild,originalStop=FakeSpan.prototype.stop,originalAsync=FakeSpan.prototype.traceAsyncFn;
 const instrument=observer.installSpanObserver(FakeSpan,e=>events.push(e),runtime);assert(instrument);
 nextSpan=new FakeSpan();const args=['make',{private:'NEVER_LOG_THIS'}];assert.equal(fakeRoot.traceChild(...args),nextSpan);assert.equal(receiver.value,fakeRoot);assert.deepEqual(argsSeen,args);
 assert.equal(nextSpan.stop(12),token);assert.equal(receiver.value,nextSpan);assert.deepEqual(argsSeen,[12]);nextSpan.stop();assert.equal(events.length,2);
 assert.throws(()=>fakeRoot.traceChild('throw-child'),e=>e===failure);
 nextSpan=new FakeSpan();fakeRoot.traceChild('seal');assert.throws(()=>nextSpan.stop('throw-stop'),e=>e===failure);assert.equal(events.length,3);nextSpan.stop();assert.equal(events.length,4);
 nextSpan=new FakeSpan();fakeRoot.traceChild('build-module-private-name');nextSpan.stop();nextSpan.stop();assert.deepEqual(instrument.counters(),{modulesStarted:1,modulesEnded:1,modulesOutstanding:0});assert.equal(events.length,4);
 nextSpan=new FakeSpan();fakeRoot.traceChild('unknown-sensitive-path',{secret:'NEVER_LOG_THIS'});nextSpan.stop();assert.equal(events.length,4);
 nextSpan=new FakeSpan();fakeRoot.traceChild('webpack-compilation',{name:'server',private:'NEVER_LOG_THIS'});assert.equal(events[4].compiler,'server');nextSpan.stop();
 nextSpan=new FakeSpan();fakeRoot.traceChild('webpack-compilation',{name:'NEVER_LOG_THIS'});assert.equal(Object.hasOwn(events[6],'compiler'),false);nextSpan.stop();assert(!JSON.stringify(events).includes('NEVER_LOG_THIS'));
 const promise=Promise.resolve(token);assert.equal(FakeSpan.prototype.traceAsyncFn,originalAsync);assert.equal(fakeRoot.traceAsyncFn(()=>promise),promise);
 instrument.restore();assert.equal(FakeSpan.prototype.traceChild,originalChild);assert.equal(FakeSpan.prototype.stop,originalStop);
 const failingObservation=observer.installSpanObserver(FakeSpan,()=>{throw failure},runtime);nextSpan=new FakeSpan();assert.equal(fakeRoot.traceChild('make'),nextSpan);assert.equal(nextSpan.stop(),token);failingObservation.restore();assert.equal(observer.installSpanObserver(class {}),null);
 const next=process.env.NEXT_TEST_DIR?path.resolve(process.env.NEXT_TEST_DIR):path.dirname(require.resolve('next/package.json'));
 assert(observer.verify(next));
 const observerPath=path.join(__dirname,'observe-next-build-memory.cjs');
 function activationProbe(cli,flags={}){return cp.spawnSync(process.execPath,['-e',"const [cli, observerPath] = process.argv.slice(1); process.argv=[process.execPath,cli,'build']; require(observerPath);",cli,observerPath],{timeout:CHILD_TIMEOUT_MS,encoding:'utf8',env:{...process.env,ZION_NEXT_MEMORY_OBSERVER:'1',DEBUG:observer.NAMESPACE,...flags}});}
 const activated=activationProbe(path.join(next,'dist/bin/next'));assert.equal(activated.status,0);assert.equal((activated.stderr.match(/\[next-memory\]/g)||[]).length,1);assert(!activated.stderr.includes('NEXT_MEMORY_OBSERVER_REJECTED'));
 for(const key of ['NEXT_PRIVATE_LOCAL_WEBPACK','NEXT_RSPACK']){const rejected=activationProbe(path.join(next,'dist/bin/next'),{[key]:'1'});assert.equal(rejected.status,0);assert(rejected.stderr.includes('NEXT_MEMORY_OBSERVER_REJECTED'));assert(!rejected.stderr.includes('[next-memory]'));}

 const realSpanConstructor=require(path.join(next,'dist/trace/trace.js')).Span;const asyncFn=realSpanConstructor.prototype.traceAsyncFn,traceFn=realSpanConstructor.prototype.traceFn;const realEvents=[];const realObserver=observer.installSpanObserver(realSpanConstructor,e=>realEvents.push(e),runtime);assert(realObserver);assert.equal(realSpanConstructor.prototype.traceAsyncFn,asyncFn);assert.equal(realSpanConstructor.prototype.traceFn,traceFn);
 const reporter=require(path.join(next,'dist/trace/report')).reporter;const report=reporter.report;reporter.report=()=>{};
 try {
   const rootSpan=new realSpanConstructor({name:'root',attrs:{path:'NEVER_LOG_REAL_PATH'}});
   const child=rootSpan.traceChild('make',{path:'NEVER_LOG_REAL_PATH'});assert(child instanceof realSpanConstructor);assert.equal(child.attrs.path,'NEVER_LOG_REAL_PATH');assert.equal(child.stop(),undefined);child.stop();
   assert.equal(rootSpan.traceChild('seal',{path:'NEVER_LOG_REAL_PATH'}).traceFn(()=>token),token);
   assert.throws(()=>rootSpan.traceChild('emit').traceFn(()=>{throw failure}),e=>e===failure);
   assert.equal(await rootSpan.traceChild('create-entrypoints').traceAsyncFn(()=>Promise.resolve(token)).catch(error=>{throw error;}),token);
   await assert.rejects(rootSpan.traceChild('generate-webpack-config').traceAsyncFn(()=>Promise.reject(failure)),e=>e===failure).catch(error=>{throw error;});
   rootSpan.traceChild('create-deferred-entrypoints').stop();
   assert.equal(realEvents.filter(e=>e.event==='start').length,6);assert.equal(realEvents.filter(e=>e.event==='end').length,6);assert(!JSON.stringify(realEvents).includes('NEVER_LOG_REAL_PATH'));
 }finally{reporter.report=report;realObserver.restore();}
 let cancelled=0;assert.throws(()=>observer.startSampler({runtime,write:()=>{},every:()=>({unref(){throw failure}}),cancel:()=>cancelled++}),e=>e===failure);assert.equal(cancelled,1);

 const rollback=cp.spawnSync(process.execPath,['--no-warnings','-e',"const [tracePath,cli,observerPath]=process.argv.slice(1);const Span=require(tracePath).Span;const old=Span.prototype.traceChild,stop=Span.prototype.stop;process.argv=[process.execPath,cli,'build'];const timer=global.setInterval;global.setInterval=()=>{throw new Error('synthetic')};require(observerPath);global.setInterval=timer;if(Span.prototype.traceChild!==old||Span.prototype.stop!==stop)process.exit(2);",path.join(next,'dist/trace/trace.js'),path.join(next,'dist/bin/next'),observerPath],{timeout:CHILD_TIMEOUT_MS,encoding:'utf8',env:{...process.env,ZION_NEXT_MEMORY_OBSERVER:'1',DEBUG:observer.NAMESPACE}});assert.equal(rollback.status,0);assert(rollback.stderr.includes('NEXT_MEMORY_OBSERVER_REJECTED'));
 // Code-shaped paths must remain inert argv data, including quotes and line separators.
 const inertCli=path.join(os.tmpdir(),`next-quote'"\\-\u2028-\u2029-;process.exit(73);/dist/bin/next`);
 const inert=activationProbe(inertCli);assert.equal(inert.status,0);assert.equal(inert.error,undefined);assert.equal(inert.stdout,'');assert(!inert.stderr.includes('[next-memory]'));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'next-observer-test-'));
 try{
  for(const file of Object.keys(observer.HASHES)){fs.mkdirSync(path.dirname(path.join(temp,file)),{recursive:true});fs.copyFileSync(path.join(next,file),path.join(temp,file));}
  fs.writeFileSync(path.join(temp,'package.json'),JSON.stringify({version:'16.4.5'}));assert(observer.verify(temp));
  fs.writeFileSync(path.join(temp,'package.json'),JSON.stringify({version:'16.4.4'}));assert.equal(observer.verify(temp),false);
  fs.writeFileSync(path.join(temp,'package.json'),JSON.stringify({version:'16.4.5'}));fs.appendFileSync(path.join(temp,'dist/build/webpack-build/impl.js'),'\n');assert.equal(observer.verify(temp),false);const rejected=activationProbe(path.join(temp,'dist/bin/next'));assert.equal(rejected.status,0);assert(rejected.stderr.includes('NEXT_MEMORY_OBSERVER_REJECTED'));assert(!rejected.stderr.includes('[next-memory]'));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
 const preload=path.join(__dirname,'observe-next-build-memory.cjs');
 const child=cp.spawnSync(process.execPath,['--no-warnings','-r',preload,'-e','require(process.argv[1]).startSampler();',preload],{timeout:CHILD_TIMEOUT_MS,encoding:'utf8'});
 assert.equal(child.status,0);assert.equal(child.error,undefined);assert.equal((child.stderr.match(/\[next-memory\]/g)||[]).length,1);
 const untouched=cp.spawnSync(process.execPath,['--no-warnings','-r',preload,'-e',"const m=require(process.argv[1]); const value={}; const promise=Promise.resolve(value); function f(){return promise} if(f()!==promise)process.exit(2); const error=new Error('sentinel');try{throw error}catch(e){if(e!==error)process.exit(3)}",preload],{timeout:CHILD_TIMEOUT_MS,encoding:'utf8',env:{...process.env,ZION_NEXT_MEMORY_OBSERVER:'1',DEBUG:observer.NAMESPACE}});
 assert.equal(untouched.status,0);assert.equal(untouched.stdout,'');assert.equal(untouched.stderr,'');
 await new Promise((resolve,reject)=>{const child=cp.spawn(process.execPath,['--no-warnings','-r',preload,'-e','require(process.argv[1]).startSampler();setInterval(()=>{},1000)',preload],{stdio:['ignore','ignore','pipe']});const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('timeout'));},CHILD_TIMEOUT_MS);child.stderr.on('data',chunk=>{if(chunk.toString().includes('[next-memory]')){child.kill('SIGTERM');}});child.on('error',reject);child.on('exit',(code,signal)=>{clearTimeout(timeout);try{assert.equal(signal,'SIGTERM');resolve();}catch(e){reject(e);}});}).catch(error=>{throw error;});
 process.stdout.write('NEXT_MEMORY_OBSERVER_TESTS_PASS\n');
}
main().catch(()=>{console.error('NEXT_MEMORY_OBSERVER_TESTS_FAILED');process.exitCode=1});
