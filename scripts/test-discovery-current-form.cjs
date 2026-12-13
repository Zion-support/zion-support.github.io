'use strict';
// Runs the real inline questionnaire script with synthetic data and no network.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash,randomUUID}=require('node:crypto');
const httpAccepted = 202;
const httpBadRequest = 400;
const httpUnavailable = 503;
const resourceDestinationCount = 15;
const millisecondsPerSecond = 1000;
const uncertainRetentionDays = 30;
// Preserve async mock contracts, including synchronous throws and promise adoption.
function promiseResult(operation) {
  return new Promise((resolve, reject) => {
    try { resolve(operation()); } catch (caughtError) { reject(caughtError); }
  });
}
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../public/discovery/index.html'), 'utf8');
assert.equal((html.match(/<form\b[^>]*\bid=["']dq["']/gi) || []).length, 1,
  'Exactly one current questionnaire is required');
assert.match(html, /<form\b[^>]*\bid="dq"[^>]*\bmethod="post"/i,
  'Native fallback must never place participant data in a GET URL');
assert.match(html, /<button\b[^>]*\btype="submit"[^>]*\bdisabled/i,
  'Sending starts disabled until the reviewed handler is installed');
assert.match(html, /<noscript>[\s\S]*?commercial@ziontechgroup\.com[\s\S]*?<\/noscript>/i,
  'No-JavaScript users get an explicit manual contact path');
assert.equal((html.match(/\bid=["']dq-results["']/gi) || []).length, 1,
  'Exactly one results region is required');
const schemas = [...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => JSON.parse(match[1]));
const discovery = schemas.find(schema => schema['@type'] === 'Service' &&
  schema.url === 'https://ziontechgroup.com/discovery/');
assert.ok(discovery, 'The Discovery service must have structured data');
assert.equal(String(discovery.offers?.price), '0', 'Discovery must remain free');
assert.equal(discovery.offers?.url, 'https://ziontechgroup.com/discovery/',
  'The free offer must lead to the online questionnaire');
assert.match(html, /<a\b[^>]*\bhref=["']#dq["'][^>]*>/i,
  'The page must link directly to its free online questionnaire');
for (const checkout of [
  'https://buy.stripe.com/9B69AU8NW5dt71t8BG4ZG09',
  'https://buy.stripe.com/8x214o8NW35l5Xp3hm4ZG0b',
]) {
  assert.ok(!html.includes(checkout), 'Legacy paid Discovery checkouts must not return');
}
function questionnaireSource(markup) {
  return [...markup.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(s => s.includes("var MAP="));
}
const source = questionnaireSource(html);
assert.ok(source, 'Questionnaire script exists');
let scenarios = 0;
function browserLocks() {
  const held=new Set();
  return {async request(key,options,callback){
    assert.equal(options.ifAvailable,true);
    if(held.has(key)){return callback(null);}
    held.add(key);try{return await callback({name:key});}catch(caughtError){throw caughtError;}finally{held.delete(key);}
  }};
}
function fixture(mode = 'accepted', script = source, options = {}) {
  const nodes=new Map(),calls=[],timers=new Map(),storage=options.storage||new Map();
  const answers={name:'Synthetic Visitor',email:'client@example.test',industry:'finance',challenge:'costs',size:'1-10',speed:'days',aiuse:'none',outcome:'save-time',deploy:'saas'};
  let valid=true,handler,release,serial=0,token=options.token??'synthetic-challenge-token';
  const button={disabled:false};
  function get(id){
    if(!nodes.has(id)){nodes.set(id,{hidden:true,innerHTML:'',textContent:'',attrs:{},scrollIntoView(){},addEventListener(type,fn){handler=fn;},reportValidity(){return valid;},querySelector(){return button;},setAttribute(k,v){this.attrs[k]=v;}});}
    return nodes.get(id);
  }
  const context={
    document:{getElementById:get,documentElement:{lang:options.locale||'pt-BR'}},
    console,
    crypto:{randomUUID,subtle:{digest(algorithm,data){return promiseResult(()=>{assert.equal(algorithm,'SHA-256');return Uint8Array.from(createHash('sha256').update(data).digest()).buffer;});}}},
    navigator:options.noLocks?{}:{locks:options.locks||browserLocks()},
    localStorage:{getItem(k){if(options.storageFails){throw Error('storage blocked');}return storage.get(k)??null;},setItem(k,v){if(options.storageFails){throw Error('storage blocked');}storage.set(k,v);}},
    window:{turnstile:{reset(){}}},
    setTimeout(fn){timers.set(++serial,fn);return serial;},clearTimeout(id){timers.delete(id);},
    fetch:(url,init)=>promiseResult(()=>{
      const data=JSON.parse(init.body);calls.push({url,options:init,data});
      const status=mode==='rejected'?httpBadRequest:mode==='http-error'?httpUnavailable:httpAccepted;
      const response={ok:status<httpBadRequest,status,json:()=>promiseResult(()=>{
        if(mode==='invalid-json'){throw new SyntaxError('Synthetic invalid JSON');}
        if(mode==='json-pending'){return new Promise(r=>{release=r;});}
        if(mode==='missing'||mode==='http-error'){return {};}
        if(mode==='null'){return null;}
        return {success:mode==='rejected'?false:mode==='string-false'?'false':mode==='string-true'?'true':true,status:mode==='rejected'?'rejected':'accepted',requestId:mode==='mismatched-id'?'00000000-0000-4000-8000-000000000001':data.requestId};
      })};
      if(mode==='network'){throw Error('Synthetic offline');}
      if(mode==='pending'){return new Promise(r=>{release=()=>r(response);});}
      return response;
    })
  };
  // Preserve the browser APIs' canonical global names.
  Reflect.set(context, 'FormData', class { entries(){return Object.entries(answers).concat([['cf-turnstile-response',token]]);} });
  Reflect.set(context, 'AbortController', AbortController);
  Reflect.set(context, 'TextEncoder', TextEncoder);
  vm.runInNewContext(script,context);
  return {answers,calls,get,button,storage,submit:()=>handler({preventDefault(){}}),setValid(v){valid=v;},setToken(v){token=v;},expire(){for(const fn of [...timers.values()]){fn();}},release(v){release(v);},timers};
}
const flush=()=>new Promise(r=>setImmediate(r));
function downloadedReport(markup) {
  const links = [...markup.matchAll(/<a\b[^>]*\bid="dq-download"[^>]*href="([^"]+)"[^>]*download="zion-discovery-summary\.txt"[^>]*>/g)];
  assert.equal(links.length, 1, 'One local download with a fixed, non-personal filename');
  const prefix = 'data:text/plain;charset=utf-8,';
  assert.ok(links[0][1].startsWith(prefix), 'The report download must stay local and plain text');
  return decodeURIComponent(links[0][1].slice(prefix.length).replace(/&#39;/g, "'"));
}
const resourceKinds = {
  pt: ['Ferramenta', 'Guia ou catálogo', 'Serviço'],
  en: ['Tool', 'Guide or catalog', 'Service'],
  es: ['Herramienta', 'Guía o catálogo', 'Servicio'],
  fr: ['Outil', 'Guide ou catalogue', 'Service'],
  de: ['Werkzeug', 'Leitfaden oder Katalog', 'Dienstleistung'],
};
async function testRecommendationMatrix(markup, locale) {
  try {
  const runtime = questionnaireSource(markup);
  assert.ok(runtime, locale + ' questionnaire script');
  const [tool, guide, service] = resourceKinds[locale];
  const roiRoute = locale === 'en' ? '/roi-calculator/' : `/roi-calculator/${locale}/`;
  const roiLabel = {
    en: 'Illustrative AI ROI Calculator',
    pt: 'Calculadora ilustrativa de ROI de IA',
    es: 'Calculadora ilustrativa de ROI de IA',
    fr: 'Calculateur de ROI indicatif de l’IA',
    de: 'Beispielrechner für den KI-ROI',
  }[locale];
  const choices = name => [...markup.matchAll(new RegExp('name="' + name + '"\\s+value="([^"]+)"', 'g'))]
    .map(match => match[1]);
  const industries = choices('industry');
  const challenges = choices('challenge');
  assert.equal(new Set(industries).size, 6);
  assert.equal(new Set(challenges).size, 5);
  const overlappingRoutes = new Map([
    ['healthcare/data', ['/ai-readiness-assessment/', '/ai-readiness-framework/', '/zion-app-network/']],
    ['finance/costs', ['/finops-consulting/', '/apps/cloud-cost-optimizer.html', roiRoute]],
    ['energy/costs', ['/finops-consulting/', '/apps/cloud-cost-optimizer.html', '/ai-energy-optimization/']],
    ['retail/sales', ['/ai-lead-generation/', '/lead-score-copilot/', '/zion-app-network/']],
  ]);
  const challengeOrder = {
    support: ['/ai-powered-customer-support/', '/ai-observability-and-incident-management/'],
    sla: ['/ai-observability-and-incident-management/', '/ai-incident-response/'],
    costs: ['/finops-consulting/', '/apps/cloud-cost-optimizer.html'],
    sales: ['/ai-lead-generation/', '/lead-score-copilot/'],
    data: ['/ai-readiness-assessment/', '/ai-readiness-framework/'],
  };
  const sectorOrder = new Map([
    ['field-service', ['/zion-app-network/field-visit-handoff-2026.html', '/ai-field-service-automation/']],
    ['healthcare', ['/ai-readiness-assessment/']],
    ['finance', ['/finops-consulting/', roiRoute]],
    ['energy', ['/ai-energy-optimization/', '/apps/cloud-cost-optimizer.html']],
    ['retail', ['/ai-lead-generation/']],
    ['other', ['/zion-app-network/', '/services/']],
  ]);
  const guideRoutes = new Set([
    '/apps/cloud-cost-optimizer.html', '/ai-readiness-framework/', '/lead-score-copilot/',
    '/zion-app-network/', '/zion-app-network/field-visit-handoff-2026.html',
  ]);
  const expectedKind = url => url === roiRoute ? tool :
    (guideRoutes.has(url) ? guide : service);
  const represented = new Set();
  for (const industry of industries) {
    for (const challenge of challenges) {
      const pair = industry + '/' + challenge;
      const form = fixture('accepted', runtime, {locale});
      Object.assign(form.answers, { industry, challenge });
      await form.submit();
      const screen = [...form.get('dq-results').innerHTML.matchAll(/<li><strong>([^<]+)<\/strong>: <a href="([^"]+)">([^<]+)<\/a><\/li>/g)];
      const paths = screen.map(match => match[2]);
      assert.ok(paths.length >= 3 && paths.length <= 4, pair + ' result count');
      assert.equal(new Set(paths).size, paths.length, pair + ' repeats a URL');
      assert.deepEqual(paths, overlappingRoutes.get(pair) || challengeOrder[challenge].concat(sectorOrder.get(industry)), pair + ' order');
      for (const [, kind, url] of screen) {assert.equal(kind, expectedKind(url), pair + ' kind: ' + url);}
      const roi = screen.filter(([, , url]) => url === roiRoute);
      assert.equal(roi.length, industry === 'finance' ? 1 : 0, pair + ' ROI recommendation count');
      if (roi.length) {
        assert.equal(roi[0][3], roiLabel, pair + ' locale-specific illustrative ROI label');
      }
      assert.equal(form.calls.length, 1, pair);
      assert.equal(form.calls[0].data.industry,industry);assert.equal(form.calls[0].data.challenge,challenge);
      assert.equal(form.calls[0].data.locale,locale);
      assert.match(downloadedReport(form.get('dq-results').innerHTML),new RegExp('Industry: '+industry+'\\nChallenge: '+challenge));
      const emailLines = downloadedReport(form.get('dq-results').innerHTML).split('\n').filter(line => line.startsWith('- '));
      assert.deepEqual(emailLines, screen.map(([, kind, url, label]) =>
        '- [' + kind + '] ' + label + ': https://ziontechgroup.com' + url), pair + ' screen/email mismatch');
      for (const url of paths) {represented.add(url);}
      scenarios++;
    }
  }
  assert.equal(represented.size, resourceDestinationCount, 'All reviewed resource destinations must remain reachable');
  } catch (caughtError) {
    throw caughtError;
  }
}
async function run() {
  try {
  {
    const mixedCase = '<SCRIPT>' + source + '</ScRiPt>';
    const extracted = questionnaireSource(mixedCase);
    assert.equal(extracted, source, 'HTML script tag names are case-insensitive');
    const f=fixture('accepted', extracted);await f.submit();
    assert.equal(f.calls.length,1);
    scenarios++;
  }
  for(const mode of ['accepted','string-true','rejected','string-false','http-error','invalid-json','missing','null','network','mismatched-id']) {
    const f=fixture(mode); await f.submit();
    assert.equal(f.calls.length,1);
    assert.equal(f.calls[0].url,'https://discovery-api.ziontechgroup.com/v1/discovery');
    assert.equal(f.calls[0].options.method,'POST');
    assert.deepEqual(Object.keys(f.calls[0].data).sort(),
      ['industry','challenge','size','speed','aiuse','outcome','deploy','name','email','locale','requestId','turnstileToken'].sort(),
      'Only the reviewed report and recipient fields may be submitted');
    assert.equal(f.calls[0].data.email,'client@example.test');
    assert.equal(f.calls[0].data.locale,'pt');
    assert.equal(f.calls[0].data.turnstileToken,'synthetic-challenge-token');
    assert.match(f.calls[0].data.requestId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/Industry: finance\nChallenge: costs/);
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/FinOps Consulting: https:\/\/ziontechgroup.com\/finops-consulting\//);
    assert.equal(f.get('dq-results').hidden,false);
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/Name: Synthetic Visitor\nEmail: client@example.test/,mode+' preserves the complete local report');
    assert.match(f.get('dq-results').innerHTML,/FinOps Consulting/);
    assert.equal(f.button.disabled,false);
    assert.equal(f.get('dq').attrs['aria-busy'],'false');
    assert.equal(f.timers.size,0);
    const status=f.get('dq-mail-status').textContent;
    const expectedPhase = new Map([
      ['accepted', 'accepted'],
      ['string-true', 'unrecognized-response'],
      ['rejected', 'rejected'],
      ['string-false', 'unrecognized-response'],
      ['http-error', 'unrecognized-response'],
      ['invalid-json', 'body'],
      ['missing', 'unrecognized-response'],
      ['null', 'unrecognized-response'],
      ['network', 'request'],
      ['mismatched-id', 'unrecognized-response'],
    ]);
    const diagnostic = f.get('dq-mail-status').attrs;
    assert.deepEqual(Object.keys(diagnostic).sort(), ['data-elapsed-ms','data-http-class','data-request-phase']);
    assert.equal(diagnostic['data-request-phase'], expectedPhase.get(mode));
    assert.equal(diagnostic['data-http-class'], mode==='network'?'none':mode==='http-error'?'5xx':mode==='rejected'?'4xx':'2xx');
    assert.match(diagnostic['data-elapsed-ms'], /^[0-9]+$/);
    if(mode==='accepted'){
      assert.match(status,/aceita pelo serviço/);
      assert.match(status,/ainda não foi confirmada/);
    } else {
      assert.doesNotMatch(status,/Solicitação aceita/);
      assert.match(f.get('dq-fallback').innerHTML,/mailto:client%40example.test\?cc=commercial@ziontechgroup.com/);
    }
    await f.submit();
    assert.equal(f.calls.length,mode==='rejected'?2:1,mode+' retry policy');
    scenarios++;
  }
  {
    const f=fixture('pending'), p=f.submit();await f.submit();
    assert.equal(f.calls.length,1);assert.equal(f.button.disabled,true);
    const saved = downloadedReport(f.get('dq-results').innerHTML);
    assert.match(saved,/Industry: finance/, 'The download is ready before the provider responds');
    f.answers.industry='healthcare';await f.submit();assert.equal(f.calls.length,1);
    assert.equal(downloadedReport(f.get('dq-results').innerHTML), saved,
      'Editing answers while sending does not change the saved report snapshot');
    f.release();await p;assert.equal(f.button.disabled,false);
    const second=f.submit();await flush();assert.equal(f.calls.length,2); // changed answers allowed
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/Industry: healthcare/,'A new questionnaire result refreshes the saved report');
    f.release(); await second;
    scenarios++;
  }
  for(const mode of ['pending','json-pending']) {
    const f=fixture(mode),p=f.submit();await flush();f.expire();await p;
    assert.equal(f.calls[0].options.signal.aborted,true);
    assert.equal(f.button.disabled,false);
    assert.match(f.get('dq-mail-status').textContent,/nenhum reenvio automático/);
    const status=f.get('dq-mail-status').textContent;
    const diagnostic = {...f.get('dq-mail-status').attrs};
    assert.equal(diagnostic['data-request-phase'],mode==='pending'?'request-timeout':'body-timeout');
    assert.equal(diagnostic['data-http-class'],mode==='pending'?'none':'2xx');
    f.release({success:true});await flush();
    assert.deepEqual(f.get('dq-mail-status').attrs,diagnostic,'late response cannot change diagnostics');
    assert.equal(f.get('dq-mail-status').textContent,status,'late response cannot change timeout state');
    await f.submit();assert.equal(f.calls.length,1);
    scenarios++;
  }
  {
    const f=fixture();await f.submit();f.answers.challenge='support';await f.submit();
    assert.equal(f.calls.length,2);f.answers.challenge='costs';await f.submit();
    assert.equal(f.calls.length,2,'earlier accepted payload remains suppressed');scenarios++;
  }
  for(const email of ['a@example.test,b@example.test','a@example.test;b@example.test','a@example.test\r\nBcc: b@example.test','bad']) {
    const f=fixture();f.answers.email=email;await f.submit();assert.equal(f.calls.length,0);scenarios++;
  }
  {
    const f=fixture();f.answers.email='COMMERCIAL@ziontechgroup.com';await f.submit();
    assert.equal(f.calls[0].data.email,'commercial@ziontechgroup.com');assert.ok(!('_cc' in f.calls[0].data));scenarios++;
  }
  {
    const f=fixture();f.setValid(false);await f.submit();assert.equal(f.calls.length,0);scenarios++;
  }
  {
    const f=fixture('rejected');f.answers.name='João D\'Ávila <img src=x onerror=alert(1)> & "QA"';await f.submit();
    assert.doesNotMatch(f.get('dq-results').innerHTML,/<img/);
    assert.doesNotMatch(f.get('dq-fallback').innerHTML,/<img/);
    assert.ok(downloadedReport(f.get('dq-results').innerHTML).includes(f.answers.name),'Unicode and HTML-sensitive characters round-trip as plain text');scenarios++;
  }

  for(const mode of ['accepted','network']){
    const storage=new Map(),first=fixture(mode,source,{storage});await first.submit();
    const saved=JSON.parse([...storage.values()][0]);
    assert.deepEqual(Object.keys(saved).sort(),mode==='accepted'?['acceptedAt','phase','requestId','version']:['phase','requestId','version']);
    assert.ok(!JSON.stringify([...storage]).includes(first.answers.email),'No contact details in persisted record');
    assert.match([...storage.keys()][0],/^zion-discovery-request-v1:[0-9a-f]{64}$/);
    const reload=fixture('accepted',source,{storage});await reload.submit();
    assert.equal(reload.calls.length,0,'Reload does not resend '+mode);
    assert.ok(reload.get('dq-mail-status').textContent.includes(saved.requestId));scenarios++;
  }
  {
    const storage=new Map(),first=fixture('rejected',source,{storage});await first.submit();
    const retry=fixture('accepted',source,{storage,token:'fresh-token'});await retry.submit();
    assert.equal(retry.calls.length,1);assert.equal(retry.calls[0].data.requestId,first.calls[0].data.requestId);
    assert.equal(retry.calls[0].data.turnstileToken,'fresh-token');scenarios++;
  }
  {
    const storage=new Map(),locks=browserLocks(),first=fixture('pending',source,{storage,locks}),other=fixture('accepted',source,{storage,locks});
    const running=first.submit();await flush();await other.submit();
    assert.equal(first.calls.length,1);assert.equal(other.calls.length,0);assert.match(other.get('dq-mail-status').textContent,/outra aba/);
    first.release();await running;await other.submit();assert.equal(other.calls.length,0);scenarios++;
  }
  {
    const storage=new Map(),first=fixture('accepted',source,{storage});await first.submit();
    const [key,value]=[...storage][0],old=JSON.parse(value);
    assert.ok(Number.isFinite(old.acceptedAt));
    old.acceptedAt=Date.now()-24*60*60*millisecondsPerSecond-1;storage.set(key,JSON.stringify(old));
    const again=fixture('accepted',source,{storage});
    assert.equal(again.calls.length,0,'An expired acceptance never starts a send by itself');
    await again.submit();assert.equal(again.calls.length,1);
    assert.notEqual(again.calls[0].data.requestId,old.requestId,'A new explicit submission after 24h gets a new reference');scenarios++;
  }
  {
    const storage=new Map(),first=fixture('network',source,{storage});await first.submit();
    const [key,value]=[...storage][0],old=JSON.parse(value);
    old.acceptedAt=Date.now()-uncertainRetentionDays*24*60*60*millisecondsPerSecond;storage.set(key,JSON.stringify(old));
    const again=fixture('accepted',source,{storage});await again.submit();assert.equal(again.calls.length,0,'Old uncertainty never expires into another automatic request');
    assert.ok(again.get('dq-mail-status').textContent.includes(old.requestId));scenarios++;
  }
  {
    const storage=new Map(),first=fixture('pending',source,{storage}),running=first.submit();await flush();
    const again=fixture('accepted',source,{storage});await again.submit();assert.equal(again.calls.length,0,'A persisted pending request blocks sending after a reload');
    first.release();await running;scenarios++;
  }
  for(const options of [{storageFails:true},{noLocks:true},{token:''}]){
    const f=fixture('accepted',source,options);await f.submit();assert.equal(f.calls.length,0);
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/FREE AI DISCOVERY/);scenarios++;
  }
  await testRecommendationMatrix(html, 'pt');
  for (const locale of Object.keys(resourceKinds)) {
    const localizedPath = path.join(__dirname, '../public', locale, 'discovery/index.html');
    await testRecommendationMatrix(fs.readFileSync(localizedPath, 'utf8'), locale);
  }
  process.stdout.write('Current Discovery: '+scenarios+' synthetic runtime scenarios passed; all fetches mocked.\n');
  } catch (caughtError) {
    throw caughtError;
  }
}
let completed=false;
process.on('beforeExit',()=>{if(!completed){console.error('Test suite did not complete');process.exitCode=1;}});
run().then(()=>{completed=true;}).catch(e=>{completed=true;console.error(e);process.exitCode=1;});
