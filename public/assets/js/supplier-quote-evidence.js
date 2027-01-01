/* Zion Supplier Quote Evidence Workbench: local-only; no orders or network calls. */
(function(root){
'use strict';
const gates=['scope','named','availability','written','costs','terms','approval','po','zion'];
const minimumMarkup = 40;
const maximumMarkup = 500;
const maximumCost = 1e9;
const centPrecisionTolerance = 0.00001;
const roundingTolerance = 1e-7;
const maximumAliasLength = 80;
const downloadCleanupDelayMs = 1000;

function calculate(row, markup, taxRate, currency) {
 if (!['USD', 'BRL', 'EUR', 'GBP', 'CAD'].includes(currency)) {
  throw new Error('Choose a supported currency.');
 }
 const rate = Number(markup);
 if (taxRate === null || taxRate === undefined || (typeof taxRate === 'string' && taxRate.trim() === '')) {
  throw new Error('Client tax rate must be between 0% and 100%.');
 }
 const tax = Number(taxRate);
 if (!Number.isFinite(rate) || rate < minimumMarkup || rate > maximumMarkup) {
  throw new Error('Markup must be between 40% and 500%.');
 }
 if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
  throw new Error('Client tax rate must be between 0% and 100%.');
 }
 const amounts = ['base', 'travel', 'freight', 'nonrecoverable', 'other'].map(key => {
  const raw = row[key];
  if (raw === '' || raw === null || raw === undefined) {
   throw new Error('Complete every cost field; use 0 only when confirmed not applicable.');
  }
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0 || amount > maximumCost) {
   throw new Error('Costs must be finite, nonnegative and at most 1 billion.');
  }
  const cents = amount * 100;
  if (Math.abs(cents - Math.round(cents)) > centPrecisionTolerance) {
   throw new Error('Use at most two decimal places for costs.');
  }
  return Math.round(cents);
 });
 const costCents = amounts.reduce((total, amount) => total + amount, 0);
 if (costCents <= 0) {
  throw new Error('Complete cost must be greater than zero.');
 }
 const sellCents = Math.ceil(costCents * (100 + rate) / 100 - roundingTolerance);
 const clientTaxCents = Math.ceil(sellCents * tax / 100 - roundingTolerance);
 const missing=gates.filter(k=>row[k]!==true);
 return {currency,cost:costCents/100,sell:sellCents/100,clientTax:clientTaxCents/100,total:(sellCents+clientTaxCents)/100,markup:rate,margin:(sellCents-costCents)/sellCents*100,missing,status:missing.length?'HOLD — planning only':'All declared gates checked — final owner review still required'};
}
root.ZionQuoteEvidence={calculate,gates};
if (typeof document === 'undefined') {
 return;
}
const $=id=>document.getElementById(id);let lastReport='';
const locale = document.documentElement.lang;
const copy = root.ZionQuoteEvidenceLocales?.[locale];
function localReport(records, currency) {
 const money = new Intl.NumberFormat(locale, {style:'currency',currency});
 const percent = new Intl.NumberFormat(locale, {style:'percent',minimumFractionDigits:2,maximumFractionDigits:2});
 const lines = ['ZION — '+copy.title,copy.internal,copy.generated+': '+new Date().toISOString(),copy.sameScope];
 for (const {name,result:r} of records) {
  lines.push('',name,r.missing.length ? copy.hold : copy.finalReview,
   copy.cost+': '+money.format(r.cost),copy.sell+': '+money.format(r.sell),
   copy.markup+': '+percent.format(r.markup/100)+' | '+copy.margin+': '+percent.format(r.margin/100),
   copy.clientTax+': '+money.format(r.clientTax),copy.total+': '+money.format(r.total),
   copy.missing+': '+(r.missing.map(key=>copy.gates[key]).join('; ')||copy.none));
 }
 if (records.length===2) {
  lines.push('',copy.delta+': '+money.format(Math.abs(records[0].result.cost-records[1].result.cost))+'. '+copy.compare);
 }
 lines.push('',copy.taxes,copy.authorization,copy.estimates,copy.confidential);
 return lines.join('\n');
}
function render(){
 $('errors').textContent='';lastReport='';$('export').disabled=true;
 try{
 const currency=$('currency').value,markup=$('markup').value,tax=$('client-tax').value;
 const records=['a','b'].filter(p=>p==='a'||$('include-b').checked).map(p=>{
 const row = {};
 for (const key of ['base', 'travel', 'freight', 'nonrecoverable', 'other']) {
  row[key] = $(p + '-' + key).value;
 }
 for (const key of gates) {
  row[key] = $(p + '-' + key).checked;
 }
 const name=$(p+'-alias').value.trim().slice(0, maximumAliasLength)||((copy?.supplier || 'Supplier')+' '+p.toUpperCase());
 return {name,result:calculate(row,markup,tax,currency)};
 });
 if (copy) {
  lastReport=localReport(records,currency);
  $('output').textContent=lastReport;
  $('export').disabled=false;
  return;
 }
 const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency}).format(n);
 const lines=['ZION — SUPPLIER QUOTE EVIDENCE WORKBENCH','INTERNAL PLANNING — not a client offer, booking, PO or authorization.','Generated: '+new Date().toISOString(),'Costs must refer to the same currency, scope and delivery window.'];
 for(const {name,result:r} of records){lines.push('',name,r.status,'Complete cost: '+money(r.cost),'Minimum sell before client tax: '+money(r.sell),'Markup: '+r.markup+'% | gross margin: '+r.margin.toFixed(2)+'%','Client tax at entered rate (not legal/tax advice): '+money(r.clientTax),'Illustrative total: '+money(r.total),'Missing declarations: '+(r.missing.join(', ')||'none — verify source documents independently'));}
 if(records.length===2){const delta=Math.abs(records[0].result.cost-records[1].result.cost);lines.push('','Complete-cost difference: '+money(delta)+'. Lower price alone does not establish the best supplier. Compare availability, minimum charges, cancellation, warranty, payment and compliance in writing.');}
 lines.push('','Prevent double counting: include supplier tax in costs only if nonrecoverable; confirm actual tax treatment with the responsible finance owner. Client taxes are separate and are not profit.','No supplier commitment, reservation, purchase, shipment, travel or dispatch without written client confirmation, applicable PO and separate Zion authorization.','Use verified current supplier offers for released prices; market references are estimates only.','Share only the approved client quote externally. Keep supplier identity, original cost and this internal comparison confidential.');
 lastReport=lines.join('\n');$('output').textContent=lastReport;$('export').disabled=false;
 }catch(e){$('errors').textContent=copy ? (Object.hasOwn(copy.errors,e.message) ? copy.errors[e.message] : copy.failure) : e.message;$('output').textContent=copy?.failure || 'No report released. Correct the inputs and evidence declarations.';}
}
if (copy) {
 $('quote-form').addEventListener('invalid',event=>{
  event.preventDefault();
  const input=event.target;
  const validity=input.validity;
  const constraint=input.id==='markup' ? (
   validity.rangeUnderflow || validity.rangeOverflow ? 'Markup must be between 40% and 500%.' : ''
  ) : input.id==='client-tax' ? (
   validity.rangeUnderflow || validity.rangeOverflow ? 'Client tax rate must be between 0% and 100%.' : ''
  ) : validity.stepMismatch ? 'Use at most two decimal places for costs.' : (
   validity.rangeUnderflow || validity.rangeOverflow ? 'Costs must be finite, nonnegative and at most 1 billion.' : ''
  );
  lastReport='';
  $('export').disabled=true;
  $('errors').textContent=copy.errors[constraint] || copy.failure;
  $('output').textContent=copy.failure;
 },true);
}
$('quote-form').addEventListener('submit',e=>{e.preventDefault();render();});
$('include-b').addEventListener('change',()=>{$('supplier-b').hidden=!$('include-b').checked;$('supplier-b').disabled=!$('include-b').checked;lastReport='';$('export').disabled=true;$('output').textContent=copy?.compareChanged || 'Recalculate after changing the comparison.';});
$('quote-form').addEventListener('input',()=>{lastReport='';$('export').disabled=true;$('output').textContent=copy?.inputChanged || 'Inputs changed. Recalculate to refresh the report.';});
$('export').addEventListener('click',()=>{
 if (!lastReport) {
  return;
 }
 const url=URL.createObjectURL(new Blob([lastReport],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='zion-supplier-evidence-internal.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url), downloadCleanupDelayMs);
});
})(typeof window==='undefined'?globalThis:window);
