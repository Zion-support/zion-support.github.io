'use strict';
// Runs the real inline questionnaire script with synthetic data and no network.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash,randomUUID}=require('node:crypto');
const acceptedStatus = 202;
const badRequestStatus = 400;
const serviceUnavailableStatus = 503;
const reviewedResourceCount = 15;
const millisecondsPerSecond = 1000;
const millisecondsPerDay = 24 * 60 * 60 * millisecondsPerSecond;
const oldUncertaintyDays = 30;
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../public/discovery/index.html'), 'utf8');
assert.equal((html.match(/<form\b[^>]*\bid=["']dq["']/gi) || []).length, 1,
  'Exactly one current questionnaire is required');
assert.match(html, /<form\b[^>]*\bid="dq"[^>]*\bmethod="post"/i,
  'Native fallback must never place participant data in a GET URL');
assert.match(html, /<form\b[^>]*\bid="dq-copy"[^>]*\bmethod="post"/i, 'Optional copy is a separate POST form');
assert.doesNotMatch(html.match(/<form id="dq"[^>]*>([\s\S]*?)<\/form>/i)[1], /name="(?:name|email)"|cf-turnstile/);
assert.doesNotMatch(html, /<script[^>]*src="https:\/\/challenges\.cloudflare\.com/);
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
assert.doesNotMatch(html, /buy\.stripe\.com/i,
  'Free Discovery links to optional plan information, never directly to paid checkout');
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
    if(held.has(key)){ return callback(null); }
    held.add(key);try{return await callback({name:key});}finally{held.delete(key);}
  }};
}
function fixture(mode = 'accepted', script = source, options = {}) {
  const nodes=new Map(),calls=[],timers=new Map(),storage=options.storage||new Map();
  const answers={name:'Synthetic Visitor',email:'client@example.test',industry:'finance',challenge:'costs',size:'1-10',speed:'days',aiuse:'none',outcome:'save-time',deploy:'saas'};
  let valid=true,release,serial=0,token=options.token??'synthetic-challenge-token';
  const button={disabled:false}, showButton={disabled:false}, handlers=new Map(), focused=[], scripts=[];
  const event={preventDefault(){}};
  let reviewed=false;
  const selectedInputs = () => [...(options.markup || html).matchAll(/<label><input type="radio" name="([^"]+)" value="([^"]+)"[^>]*>([^<]+)<\/label>/g)]
    .filter(([, name, value]) => answers[name] === value)
    .map(([, name, , label]) => ({name, labels:[{textContent:label}]}));
  function get(id){
    if(!nodes.has(id)){
      nodes.set(id,{hidden:true,open:false,innerHTML:'',textContent:'',attrs:{},
      focus(){focused.push(id);},elements:{namedItem:k=>({focus(){focused.push(k);}})},
      addEventListener(type,fn){handlers.set(id+':'+type,fn);},requestSubmit(){handlers.get(id+':submit')(event);},
      reportValidity(){return valid;},querySelector(){return id==='dq'?showButton:button;},querySelectorAll(selector){assert.equal(selector,'input[type="radio"]:checked');return selectedInputs();},setAttribute(k,v){this.attrs[k]=v;}});
    }
    return nodes.get(id);
  }
  const context={
    document:{getElementById:get,documentElement:{lang:options.locale||'pt-BR'},createElement(){return {addEventListener(){}};},head:{append(script){scripts.push(script.src);}}},
    FormData:class{
      constructor(form){this.form=form;}
      entries(){const {name,email,...questions}=answers;return Object.entries(
        this.form===get('dq')?questions:{name,email,'cf-turnstile-response':token});}
    },
    AbortController,TextEncoder,console,
    crypto:{randomUUID,subtle:{async digest(algorithm,data){assert.equal(algorithm,'SHA-256');return Uint8Array.from(createHash('sha256').update(data).digest()).buffer;}}},
    navigator:options.noLocks?{}:{locks:options.locks||browserLocks()},
    localStorage:{getItem(k){if(options.storageFails){ throw Error('storage blocked'); }return storage.get(k)??null;},setItem(k,v){if(options.storageFails){ throw Error('storage blocked'); }storage.set(k,v);}},
    window:{turnstile:{reset(){}}},
    setTimeout(fn){timers.set(++serial,fn);return serial;},clearTimeout(id){timers.delete(id);},
    fetch:async(url,init)=>{
      const data=JSON.parse(init.body);calls.push({url,options:init,data});
      const status=mode==='rejected'?badRequestStatus:mode==='http-error'?serviceUnavailableStatus:acceptedStatus;
      const response={ok:status<badRequestStatus,status,json:async()=>{
        if(mode==='invalid-json'){ throw new SyntaxError('Synthetic invalid JSON'); }
        if(mode==='json-pending'){ return new Promise(r=>{release=r;}); }
        if(mode==='missing'||mode==='http-error'){ return {}; }
        if(mode==='null'){ return null; }
        return {success:mode==='rejected'?false:mode==='string-false'?'false':mode==='string-true'?'true':true,status:mode==='rejected'?'rejected':'accepted',requestId:mode==='mismatched-id'?'00000000-0000-4000-8000-000000000001':data.requestId,...options.rejectionCode?{code:options.rejectionCode}:{}};
      }};
      if(mode==='network'){ throw Error('Synthetic offline'); }
      if(mode==='pending'){ return new Promise(r=>{release=()=>r(response);}); }
      return response;
    }
  };
  vm.runInNewContext(script,context);
  const show=()=>{handlers.get('dq:submit')(event);reviewed=true;};
  const openCopy=()=>{get('dq-copy-options').open=true;handlers.get('dq-copy-options:toggle')(event);};
  const copy=()=>handlers.get('dq-copy:submit')(event);
  return {answers,calls,get,button,storage,show,openCopy,copy,focused,scripts,
    change(){handlers.get('dq:change')(event);reviewed=false;},
    submit(){if(!reviewed){show();}openCopy();return copy();},
    setValid(v){valid=v;},setToken(v){token=v;},expire(){for(const fn of [...timers.values()]){fn();}},release(v){release(v);},timers};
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
  const runtime = questionnaireSource(markup);
  assert.ok(runtime, locale + ' questionnaire script');
  const [tool, guide, service] = resourceKinds[locale];
  const choices = name => [...markup.matchAll(new RegExp('name="' + name + '"\\s+value="([^"]+)"', 'g'))]
    .map(match => match[1]);
  const industries = choices('industry');
  const challenges = choices('challenge');
  assert.equal(new Set(industries).size, 6);
  assert.equal(new Set(challenges).size, 5);
  const overlappingRoutes = {
    'healthcare/data': ['/ai-readiness-assessment/', '/ai-readiness-framework/', '/zion-app-network/'],
    'finance/costs': ['/finops-consulting/', '/apps/cloud-cost-optimizer.html', '/roi-calculator/'],
    'energy/costs': ['/finops-consulting/', '/apps/cloud-cost-optimizer.html', '/ai-energy-optimization/'],
    'retail/sales': ['/ai-lead-generation/', '/lead-score-copilot/', '/zion-app-network/'],
  };
  const challengeOrder = {
    support: ['/ai-powered-customer-support/', '/ai-observability-and-incident-management/'],
    sla: ['/ai-observability-and-incident-management/', '/ai-incident-response/'],
    costs: ['/finops-consulting/', '/apps/cloud-cost-optimizer.html'],
    sales: ['/ai-lead-generation/', '/lead-score-copilot/'],
    data: ['/ai-readiness-assessment/', '/ai-readiness-framework/'],
  };
  const sectorOrder = {
    'field-service': ['/zion-app-network/field-visit-handoff-2026.html', '/ai-field-service-automation/'],
    healthcare: ['/ai-readiness-assessment/'],
    finance: ['/finops-consulting/', '/roi-calculator/'],
    energy: ['/ai-energy-optimization/', '/apps/cloud-cost-optimizer.html'],
    retail: ['/ai-lead-generation/'],
    other: ['/zion-app-network/', '/services/'],
  };
  const guideRoutes = new Set([
    '/apps/cloud-cost-optimizer.html', '/ai-readiness-framework/', '/lead-score-copilot/',
    '/zion-app-network/', '/zion-app-network/field-visit-handoff-2026.html',
  ]);
  const expectedKind = url => url === '/roi-calculator/' ? tool :
    (guideRoutes.has(url) ? guide : service);
  const represented = new Set();
  for (const industry of industries) {
    for (const challenge of challenges) {
      const pair = industry + '/' + challenge;
      const form = fixture('accepted', runtime, {locale,markup});
      Object.assign(form.answers, { industry, challenge });
      await form.submit();
      const screen = [...form.get('dq-results').innerHTML.matchAll(/<li><strong>([^<]+)<\/strong>: <a href="([^"]+)">([^<]+)<\/a><\/li>/g)];
      const paths = screen.map(match => match[2]);
      assert.ok(paths.length >= 3 && paths.length <= 4, pair + ' result count');
      assert.equal(new Set(paths).size, paths.length, pair + ' repeats a URL');
      assert.deepEqual(paths, overlappingRoutes[pair] || challengeOrder[challenge].concat(sectorOrder[industry]), pair + ' order');
      for (const [, kind, url] of screen) { assert.equal(kind, expectedKind(url), pair + ' kind: ' + url); }
      assert.equal(form.calls.length, 1, pair);
      assert.equal(form.calls[0].data.industry,industry);assert.equal(form.calls[0].data.challenge,challenge);
      assert.equal(form.calls[0].data.locale,locale);
      const report = downloadedReport(form.get('dq-results').innerHTML);
      const labels = {pt:['Setor','Desafio'],en:['Industry','Challenge'],es:['Sector','Desafío'],
        de:['Branche','Herausforderung'],fr:['Secteur','Défi']}[locale];
      const copy = (name, value) => [...markup.matchAll(/<label><input type="radio" name="([^"]+)" value="([^"]+)"[^>]*>([^<]+)<\/label>/g)]
        .find(([, field, option]) => name === field && value === option)[3].trim();
      assert.ok(report.includes(labels[0]+': '+copy('industry',industry)+'\n'+labels[1]+': '+copy('challenge',challenge)+'\n'),
        locale+' '+pair+' presents the visible choices');
      const emailLines = downloadedReport(form.get('dq-results').innerHTML).split('\n').filter(line => line.startsWith('- '));
      assert.deepEqual(emailLines, screen.map(([, kind, url, label]) =>
        '- [' + kind + '] ' + label + ': https://ziontechgroup.com' + url), pair + ' screen/email mismatch');
      for (const url of paths) { represented.add(url); }
      scenarios++;
    }
  }
  assert.equal(represented.size, reviewedResourceCount, 'All reviewed resource destinations must remain reachable');
}
async function testNameValidation(markup, locale) {
  try {
    const runtime = questionnaireSource(markup);
    // Independent expected copy also keeps this suite runnable in its existing sparse CI checkout.
    const message = {
      pt:'Revise o campo Nome: use até 120 caracteres, com letras, números, espaços, pontos, apóstrofos, parênteses ou hífens simples (-). O resumo continua disponível.',
      en:'Check the Name field: use up to 120 characters consisting of letters, numbers, spaces, periods, apostrophes, parentheses or simple hyphens (-). Your summary remains available.',
      es:'Revise el campo Nombre: use hasta 120 caracteres, con letras, números, espacios, puntos, apóstrofos, paréntesis o guiones simples (-). El resumen sigue disponible.',
      fr:'Vérifiez le champ Nom : utilisez au maximum 120 caractères parmi les lettres, chiffres, espaces, points, apostrophes, parenthèses ou traits d’union simples (-). Le récapitulatif reste disponible.',
      de:'Prüfen Sie das Feld Name: Verwenden Sie höchstens 120 Zeichen aus Buchstaben, Zahlen, Leerzeichen, Punkten, Apostrophen, Klammern oder einfachen Bindestrichen (-). Die Zusammenfassung bleibt verfügbar.'
    }[locale];
    const invalid = fixture('accepted', runtime, {locale, markup});
    invalid.answers.name = 'TESTE INTERNO ZION — QA 20261214-DF5BBB6E';
    await invalid.submit();
    assert.equal(invalid.calls.length, 0, locale + ' rejects the known invalid name before any POST');
    assert.equal(invalid.storage.size, 0, 'Local validation does not create a delivery reference');
    assert.equal(invalid.get('dq-mail-status').textContent, message, locale + ' explains the name rule');
    assert.equal(invalid.get('dq-mail-status').attrs['data-request-phase'], 'invalid-name');
    assert.equal(invalid.get('dq-mail-status').attrs['data-http-class'], 'none');
    assert.doesNotMatch(downloadedReport(invalid.get('dq-results').innerHTML), /TESTE INTERNO ZION/,
      'Recommendations and the local report remain available when sending is blocked');
    assert.equal(invalid.button.disabled, false);
    invalid.answers.name = 'TESTE INTERNO ZION - QA 20261214-DF5BBB6E';
    await invalid.submit();
    assert.equal(invalid.calls.length, 1, 'An explicit submit after correcting the name can request delivery');
    await invalid.submit();
    assert.equal(invalid.calls.length, 1, 'Existing duplicate suppression still applies after correction');
    scenarios++;

    const unicode = fixture('accepted', runtime, {locale, markup});
    unicode.answers.name = "João D’Ávila O'Connor (QA-2) 李";
    await unicode.submit();
    assert.equal(unicode.calls.length, 1, 'Names allowed by the existing API remain accepted');
    assert.equal(unicode.calls[0].data.name, unicode.answers.name, 'Name characters are preserved');
    scenarios++;

    const rejected = fixture('rejected', runtime, {locale, markup, rejectionCode:'invalid_name'});
    await rejected.submit();
    assert.equal(rejected.calls.length, 1);
    assert.ok(rejected.get('dq-mail-status').textContent.startsWith(message),
      locale + ' explains an explicit invalid_name response from the API');
    assert.ok(rejected.get('dq-mail-status').textContent.includes(rejected.calls[0].data.requestId),
      'An actual rejection keeps its delivery reference');
    assert.equal(rejected.get('dq-mail-status').attrs['data-request-phase'], 'rejected');
    scenarios++;
  } catch (error) {
    throw new Error(`Name validation contract failed for ${locale}`, {cause:error});
  }
}
async function run() {
  try {
    const f=fixture();
    await f.copy();assert.equal(f.calls.length,0,'No copy before local recommendations');
    f.answers.name='';f.answers.email='';
    f.show();assert.equal(f.get('dq-results').hidden,false);
    assert.equal(f.get('dq-copy-options').hidden,false);assert.equal(f.get('dq-copy-options').open,false);
    assert.deepEqual(f.focused,['dq-results']);assert.equal(f.storage.size,0);assert.deepEqual(f.scripts,[]);assert.equal(f.calls.length,0);
    f.openCopy();f.openCopy();assert.deepEqual(f.scripts,['https://challenges.cloudflare.com/turnstile/v0/api.js']);assert.equal(f.calls.length,0);
    await f.copy();assert.equal(f.focused.at(-1),'name');assert.equal(f.calls.length,0);
    f.answers.name='Synthetic Visitor';f.answers.email='bad';await f.copy();
    assert.equal(f.focused.at(-1),'email');assert.equal(f.calls.length,0);assert.equal(f.get('dq-results').hidden,false);
    f.answers.email='client@example.test';await f.copy();assert.equal(f.calls.length,1);
    assert.match(f.get('dq-mail-status').textContent,/entrega .* ainda não foi confirmada/);
    f.answers.challenge='support';f.change();assert.equal(f.get('dq-copy-options').hidden,true);
    await f.copy();assert.equal(f.calls.length,1);scenarios++;
  } catch (error) {
    throw new Error('Discovery optional copy contract failed', {cause:error});
  }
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
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/Setor: Finanças \/ FinOps\nDesafio: Custos de cloud e operação\nTamanho da empresa: 1–10\nPrazo para resultados: Dias\nUso de IA: Ainda não\nResultado prioritário: Economizar tempo\nImplantação: SaaS\n\nRecursos recomendados:/);
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/FinOps Consulting: https:\/\/ziontechgroup.com\/finops-consulting\//);
    assert.equal(f.get('dq-results').hidden,false);
    assert.doesNotMatch(downloadedReport(f.get('dq-results').innerHTML),/Synthetic Visitor|client@example\.test/,mode+' keeps contact out of the local report');
    assert.match(f.get('dq-results').innerHTML,/FinOps Consulting/);
    assert.equal(f.button.disabled,false);
    assert.equal(f.get('dq-copy').attrs['aria-busy'],'false');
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
      const href = f.get('dq-fallback').innerHTML.match(/href="([^"]+)"/)[1].replace(/&amp;/g,'&');
      const manual = new URL(href);
      assert.equal(manual.pathname,'client%40example.test');
      assert.equal(manual.searchParams.get('cc'),'commercial@ziontechgroup.com');
      assert.equal(manual.searchParams.get('subject'),'Resultados do Discovery gratuito de IA');
      const manualLines = manual.searchParams.get('body').split('\n');
      assert.deepEqual(manualLines.splice(1, 2), ['Nome: Synthetic Visitor', 'E-mail: client@example.test']);
      assert.equal(manualLines.join('\n'),downloadedReport(f.get('dq-results').innerHTML)+'\n\nReferência: '+f.calls[0].data.requestId);
    }
    await f.submit();
    assert.equal(f.calls.length,mode==='rejected'?2:1,mode+' retry policy');
    scenarios++;
  }
  {
    const f=fixture('pending'), p=f.submit();await f.submit();
    assert.equal(f.calls.length,1);assert.equal(f.button.disabled,true);
    const saved = downloadedReport(f.get('dq-results').innerHTML);
    assert.match(saved,/Setor: Finanças \/ FinOps/, 'The download is ready before the provider responds');
    f.answers.industry='healthcare';await f.submit();assert.equal(f.calls.length,1);
    assert.equal(downloadedReport(f.get('dq-results').innerHTML), saved,
      'Editing answers while sending does not change the saved report snapshot');
    f.release();await p;assert.equal(f.button.disabled,false);
    f.show();const second=f.submit();await flush();assert.equal(f.calls.length,2); // changed answers allowed
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/Setor: Saúde/,'A new questionnaire result refreshes the saved report');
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
    const f=fixture();await f.submit();f.answers.challenge='support';f.show();await f.submit();
    assert.equal(f.calls.length,2);f.answers.challenge='costs';f.show();await f.submit();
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
    assert.equal(f.calls.length,0,'Invalid contact input never reaches the provider');
    assert.doesNotMatch(f.get('dq-results').innerHTML,/<img/);
    assert.doesNotMatch(f.get('dq-fallback').innerHTML,/<img/);
    assert.ok(!downloadedReport(f.get('dq-results').innerHTML).includes(f.answers.name),'Local report omits contact details');
    assert.equal(f.get('dq-fallback').innerHTML,'','An invalid name cannot populate a manual fallback');scenarios++;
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
    old.acceptedAt=Date.now()-millisecondsPerDay-1;storage.set(key,JSON.stringify(old));
    const again=fixture('accepted',source,{storage});
    assert.equal(again.calls.length,0,'An expired acceptance never starts a send by itself');
    await again.submit();assert.equal(again.calls.length,1);
    assert.notEqual(again.calls[0].data.requestId,old.requestId,'A new explicit submission after 24h gets a new reference');scenarios++;
  }
  {
    const storage=new Map(),first=fixture('network',source,{storage});await first.submit();
    const [key,value]=[...storage][0],old=JSON.parse(value);
    old.acceptedAt=Date.now()-oldUncertaintyDays*millisecondsPerDay;storage.set(key,JSON.stringify(old));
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
    assert.match(downloadedReport(f.get('dq-results').innerHTML),/DISCOVERY GRATUITO DE IA/);scenarios++;
  }
  await testRecommendationMatrix(html, 'pt');
  try {
    await testNameValidation(html, 'pt');
  } catch (error) {
    throw new Error('Canonical Discovery name validation failed', {cause:error});
  }
  for (const locale of Object.keys(resourceKinds)) {
    const localizedPath = path.join(__dirname, '../public', locale, 'discovery/index.html');
    const localizedMarkup = fs.readFileSync(localizedPath, 'utf8');
    await testRecommendationMatrix(localizedMarkup, locale);
    try {
      await testNameValidation(localizedMarkup, locale);
    } catch (error) {
      throw new Error(`Localized Discovery name validation failed for ${locale}`, {cause:error});
    }
  }
  process.stdout.write('Current Discovery: '+scenarios+' synthetic runtime scenarios passed; all fetches mocked.\n');
}
let completed=false;
process.on('beforeExit',()=>{if(!completed){console.error('Test suite did not complete');process.exitCode=1;}});
run().then(()=>{completed=true;}).catch(e=>{completed=true;console.error(e);process.exitCode=1;});
