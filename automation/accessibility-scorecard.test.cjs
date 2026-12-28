'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { summarize } = require('./accessibility-scorecard.cjs');

const NOW=Date.parse('2026-12-27T12:00:00Z');
const ROUTES=['/','/about/','/services/','/solutions/','/contact/','/blog/','/pricing/'];
function fixture() {
  return {
    run:{id:123,run_attempt:2,head_branch:'main',head_sha:'a'.repeat(40),status:'completed',conclusion:'success',event:'schedule',run_started_at:'2026-12-22T08:00:00Z',updated_at:'2026-12-22T08:10:00Z'},
    report:{schemaVersion:1,source:'static-mirror-axe',baseUrl:'http://localhost:3000',status:'complete',failureStage:null,measuredAt:'2026-12-22T08:05:00Z',provenance:{revision:'a'.repeat(40),runId:'123',runAttempt:'2'},expectedRoutes:[...ROUTES],outcomes:ROUTES.map((route,index)=>({route,status:'complete',violations:index%3}))},
  };
}
test('measured count, observed routes and provenance only; no score or threshold fabricated',()=>{
 const {report,run}=fixture();
 const result=summarize(report,run,NOW);
 assert.equal(result.totalViolations,6);
 assert.equal(result.routesWithViolations,4);
 assert.equal(result.routeCount,7);
 assert.deepEqual(result.provenance,report.provenance);
 assert.equal(Object.hasOwn(result,'median'),false);
 assert.equal(Object.hasOwn(result,'failing'),false);
});
for(const [name,alter] of [
 ['missing report',d=>{d.report=null;}],
 ['missing run',d=>{d.run=null;}],
 ['old schema',d=>{d.report.schemaVersion=0;}],
 ['failed latest run',d=>{d.run.conclusion='failure';}],
 ['in-progress latest run',d=>{d.run.status='in_progress';}],
 ['wrong branch',d=>{d.run.head_branch='other';}],
 ['PR audit',d=>{d.run.event='pull_request';}],
 ['wrong revision',d=>{d.report.provenance.revision='b'.repeat(40);}],
 ['wrong run',d=>{d.report.provenance.runId='456';}],
 ['wrong attempt',d=>{d.report.provenance.runAttempt='1';}],
 ['stale report',d=>{d.report.measuredAt='2026-12-10T08:10:00Z';d.run.run_started_at='2026-12-10T08:00:00Z';d.run.updated_at='2026-12-10T08:15:00Z';}],
 ['before start',d=>{d.report.measuredAt='2026-12-22T07:59:00Z';}],
 ['after completion',d=>{d.report.measuredAt='2026-12-22T08:11:00Z';}],
 ['invalid timestamp',d=>{d.report.measuredAt='x';}],
 ['future run',d=>{d.run.updated_at='2026-12-28T08:00:00Z';}],
 ['wrong source',d=>{d.report.source='other';}],
 ['wrong base URL',d=>{d.report.baseUrl='http://example.invalid';}],
 ['wrong expected scope',d=>{d.report.expectedRoutes.pop();}],
 ['missing route',d=>{d.report.outcomes.pop();}],
 ['duplicate route',d=>{d.report.outcomes[1].route='/';}],
 ['error status',d=>{d.report.outcomes[1].status='error';}],
 ['not-run status',d=>{d.report.outcomes[1].status='not-run';}],
 ['missing count',d=>{delete d.report.outcomes[1].violations;}],
 ['negative count',d=>{d.report.outcomes[1].violations=-1;}],
 ['fractional count',d=>{d.report.outcomes[1].violations=1.5;}],
 ['incomplete evidence',d=>{d.report.status='error';}],
 ['failure stage',d=>{d.report.failureStage='cleanup';}],
 ['unsafe integer sum',d=>{d.report.outcomes[1].violations=Number.MAX_SAFE_INTEGER;}],
]) {
 test(name+' rejected',()=>{const d=fixture();alter(d);assert.throws(()=>summarize(d.report,d.run,NOW));});
}
