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

// Exact standalone HTML defaults and shared event-driven script in an isolated VM.
const editions = [['', 'en'], ['.pt-br', 'pt-BR'], ['.es', 'es'], ['.fr', 'fr'], ['.de', 'de']];
const costKeys = ['base', 'travel', 'freight', 'nonrecoverable', 'other'];
const costIds = ['a', 'b'].flatMap(prefix => costKeys.map(key => `${prefix}-${key}`));
const moneyIds = ['client-tax', ...costIds];
const expectedSingleSupplierSell = 350;
const expectedComparisonTaxA = 14;
const expectedComparisonTotalA = 154;
const expectedComparisonSellB = 175;
const expectedComparisonTaxB = 17.5;
const expectedComparisonTotalB = 192.5;
const expectedComparisonDifference = 25;
const quoteSource = fs.readFileSync('public/assets/js/supplier-quote-evidence.js', 'utf8');
const localeSource = fs.readFileSync('public/assets/js/supplier-quote-evidence-locales.js', 'utf8');
function worksheet(suffix, locale) {
 const source = fs.readFileSync(`public/apps/supplier-quote-evidence-workbench${suffix}.html`, 'utf8');
 const nodes = new Map();
 for (const [tag] of source.matchAll(/<[a-z][^>]*\bid="[^"]+"[^>]*>/gi)) {
  const id = /\bid="([^"]+)"/.exec(tag)[1];
  const listeners = new Map();
  nodes.set(id, {
   value: /\bvalue="([^"]*)"/.exec(tag)?.[1] ?? '',
   checked: /\schecked(?:\s|>)/.test(tag),
   hidden: /\shidden(?:\s|>)/.test(tag),
   disabled: /\sdisabled(?:\s|>)/.test(tag),
   required: /\srequired(?:\s|>)/.test(tag),
   textContent: '',
   addEventListener(event, listener) {
    if (!listeners.has(event)) {
     listeners.set(event, []);
    }
    listeners.get(event).push(listener);
   },
   dispatch(event) {
    let prevented = false;
    for (const listener of listeners.get(event) || []) {
     listener({target: this, preventDefault() { prevented = true; }});
    }
    return prevented;
   },
  });
 }
 const firstCurrency = /<select id="currency"[^>]*>\s*<option>([^<]+)<\/option>/.exec(source);
 assert.ok(firstCurrency);
 nodes.get('currency').value = firstCurrency[1];
 const document = {documentElement: {lang: locale}, getElementById(id) {
  assert.ok(nodes.has(id), `known local element: ${id}`);
  return nodes.get(id);
 }};
 const context = {document};
 Object.defineProperty(context, 'Intl', {value: Intl, writable: true, enumerable: true, configurable: true});
 context.window = context;
 vm.createContext(context);
 vm.runInContext(localeSource, context, {timeout: 1000});
 vm.runInContext(quoteSource, context, {timeout: 1000});
 return {node: id => document.getElementById(id), locale, source,
  submit() {assert.equal(document.getElementById('quote-form').dispatch('submit'), true);}};
}
function setQuote(app, prefix, base) {
 for (const key of costKeys) {
  app.node(`${prefix}-${key}`).value = '0';
 }
 app.node(`${prefix}-base`).value = base;
}
function reportIsBlocked(app) {
 assert.equal(app.node('export').disabled, true);
 assert.ok(app.node('errors').textContent);
}
for (const unknownTax of ['', ' ', null, undefined]) {
 test(`unknown client tax ${String(unknownTax)} rejected before coercion`, () => {
  assert.throws(() => calculate(row, minimumMarkup, unknownTax, 'USD'));
 });
}
for (const [suffix, locale] of editions) {
 test(`${locale}: fresh cost and client-tax inputs have no assumed zero`, () => {
  const app = worksheet(suffix, locale);
  assert.deepEqual(moneyIds.map(id => app.node(id).value), Array(moneyIds.length).fill(''));
  assert.equal(app.node('markup').value, '40');
  assert.equal(app.node('currency').value, 'USD');
  assert.equal(app.node('include-b').checked, false);
  assert.equal(app.node('supplier-b').disabled, true);
  assert.equal(app.node('supplier-b').hidden, true);
  assert.equal(costIds.filter(id => id.startsWith('b-')).some(id => app.node(id).required), false);
  assert.equal(app.node('export').disabled, true);
 });
 test(`${locale}: only A base cannot generate or export report`, () => {
  const app = worksheet(suffix, locale);
  app.node('a-base').value = '250';
  app.node('client-tax').value = '0';
  app.submit();
  reportIsBlocked(app);
 });
 test(`${locale}: known A costs but unknown client tax block report`, () => {
  const app = worksheet(suffix, locale);
  setQuote(app, 'a', '250');
  app.node('client-tax').value = '';
  app.submit();
  reportIsBlocked(app);
 });
 test(`${locale}: explicit zero costs and tax permit A, ignored B stays disabled`, () => {
  const app = worksheet(suffix, locale);
  setQuote(app, 'a', '250');
  app.node('client-tax').value = '0';
  app.submit();
  const money = n => new Intl.NumberFormat(locale, {style:'currency',currency:'USD'}).format(n);
  assert.equal(app.node('export').disabled, false);
  assert.ok(app.node('output').textContent.includes(money(expectedSingleSupplierSell)));
  assert.match(app.node('output').textContent, /HOLD|PENDENTE|PENDIENTE|ATTENTE|WARTEN|OFFEN|Planung/i);
  assert.equal(app.node('supplier-b').disabled, true);
  app.node('a-travel').value = '';
  app.node('quote-form').dispatch('input');
  assert.equal(app.node('export').disabled, true);
  assert.ok(!app.node('output').textContent.includes(money(expectedSingleSupplierSell)));
  app.submit();
  reportIsBlocked(app);
 });
 test(`${locale}: enabled B with only base cannot generate a comparison`, () => {
  const app = worksheet(suffix, locale);
  setQuote(app, 'a', '250');
  app.node('client-tax').value = '0';
  app.node('include-b').checked = true;
  app.node('include-b').dispatch('change');
  assert.equal(app.node('supplier-b').disabled, false);
  assert.equal(app.node('supplier-b').hidden, false);
  app.node('b-base').value = '100';
  app.submit();
  reportIsBlocked(app);
 });
 test(`${locale}: explicit B zeros, tax separately calculated and reviewed gates not authorization`, () => {
  const app = worksheet(suffix, locale);
  setQuote(app, 'a', '100');
  setQuote(app, 'b', '100');
  app.node('b-travel').value = '25';
  app.node('client-tax').value = '10';
  app.node('include-b').checked = true;
  app.node('include-b').dispatch('change');
  for (const prefix of ['a', 'b']) {
   for (const gate of gates) {
    app.node(`${prefix}-${gate}`).checked = true;
   }
  }
  app.submit();
  const report = app.node('output').textContent;
  const money = n => new Intl.NumberFormat(locale, {style:'currency',currency:'USD'}).format(n);
  assert.equal(app.node('export').disabled, false);
  for (const value of [expectedBaseSell, expectedComparisonTaxA, expectedComparisonTotalA, expectedComparisonSellB, expectedComparisonTaxB, expectedComparisonTotalB, expectedComparisonDifference]) {
   assert.ok(report.includes(money(value)), `value ${value}`);
  }
  // Pure calculation independently enforces the manual-review guard, even with every declaration checked.
  const ready = {...row};
  for (const gate of gates) {
   ready[gate] = true;
  }
  assert.match(calculate(ready, minimumMarkup, 10, 'USD').status, /owner review/);
 });
}
