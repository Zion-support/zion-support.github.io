const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sandbox={};vm.runInNewContext(fs.readFileSync('public/assets/js/supplier-quote-evidence.js','utf8'),sandbox);
const {calculate,gates}=sandbox.ZionQuoteEvidence;
const row={base:100,travel:0,freight:0,nonrecoverable:0,other:0};
const minimumMarkup = 40;
const expectedBaseSell = 140;
const expectedMargin = 28.571428;
const marginTolerance = 0.0001;
const expectedCompleteCost = 130;
const expectedCompleteSell = 182;
const expectedClientTax = 18.2;
const expectedTotal = 200.2;
const expectedRoundedSell = 0.02;
const belowMinimumMarkup = 39;
const invalidCostPrecision = 0.001;
const aboveMaximumTax = 101;

test('40 percent markup is 140 sell and 28.57 percent margin',()=>{
 const r=calculate(row,minimumMarkup,0,'USD');
 assert.equal(r.sell,expectedBaseSell);
 assert.ok(Math.abs(r.margin-expectedMargin)<marginTolerance);
 assert.match(r.status,/HOLD/);
});
test('all complete costs included and client tax separate',()=>{
 const r=calculate({...row,travel:10,freight:5,nonrecoverable:5,other:10},minimumMarkup,10,'BRL');
 assert.equal(r.cost,expectedCompleteCost);
 assert.equal(r.sell,expectedCompleteSell);
 assert.equal(r.clientTax,expectedClientTax);
 assert.equal(r.total,expectedTotal);
});
test('round selling floor upward to cents',()=>{
 assert.equal(calculate({...row,base:.01},minimumMarkup,0,'EUR').sell,expectedRoundedSell);
});
test('below-minimum markup is rejected',()=>assert.throws(()=>calculate(row,belowMinimumMarkup,0,'USD')));
test('invalid/negative/missing/precision/zero costs rejected',()=>{
 for(const base of [-1,NaN,Infinity,'',undefined,invalidCostPrecision,0]) {
  assert.throws(()=>calculate({...row,base},minimumMarkup,0,'USD'));
 }
});
test('invalid tax and unknown currency rejected',()=>{
 assert.throws(()=>calculate(row,minimumMarkup,aboveMaximumTax,'USD'));
 assert.throws(()=>calculate(row,minimumMarkup,-1,'USD'));
 assert.throws(()=>calculate(row,minimumMarkup,0,'XYZ'));
});
test('every declared gate required; even complete gates are not authorization',()=>{
 const ready={...row};
 for(const k of gates) {
  ready[k]=true;
 }
 assert.match(calculate(ready,minimumMarkup,0,'CAD').status,/owner review/);
 for(const k of gates) {
  assert.match(calculate({...ready,[k]:false},minimumMarkup,0,'CAD').status,/HOLD/);
 }
});
test('tool source never calls network or persistent storage',()=>{const t=fs.readFileSync('public/assets/js/supplier-quote-evidence.js','utf8');assert.doesNotMatch(t,/fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage/);});

