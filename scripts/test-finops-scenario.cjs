'use strict';
// Read-only validation of the real publish artifact. Never render test fixtures into out/.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const copy=JSON.parse(fs.readFileSync(path.join(root,'content/finops-scenario.json'),'utf8'));
const L=['en','pt','es','fr','de'];
const expectedReciprocalPages=20;
const origin='https://ziontechgroup.com';
const prefix=l=>l==='en'?'/':'/'+l+'/';
const route=(l,guide=false)=>prefix(l)+'apps/finops-'+(guide?'pilot-guide':'scenario-estimator')+'.html';
const htmlEscapes=new Map([['&','&amp;'],['<','&lt;'],['>','&gt;'],['"','&quot;'],["'",'&#39;']]);
const esc=s=>String(s).replace(/[&<>"']/g,x=>htmlEscapes.get(x));
const file=(dir,u)=>path.join(dir,u.slice(1)+(u.endsWith('/')?'index.html':''));
function checkLegacyAlias(h){
 const target=route('en');
 assert(h.includes('<html lang="en"'), 'Legacy FinOps entry language');
 const refresh=[...h.matchAll(/<meta\b[^>]*http-equiv="refresh"[^>]*content="([^"]*)"[^>]*>/gi)];
 assert.equal(refresh.length,1,'One legacy FinOps redirect');
 assert.equal(refresh[0][1],'0;url='+target,'Legacy FinOps opens the calculator');
 assert(h.includes('rel="canonical" href="'+origin+target+'"'),'Legacy FinOps canonical calculator');
 assert(h.includes('href="'+target+'"'),'Legacy FinOps usable fallback link');
 for(const locale of L){assert(h.includes('href="'+route(locale)+'"'),'Legacy FinOps language destination '+locale);}
 assert(!/finops-consulting|<script\b|<form\b/i.test(h),'Legacy FinOps has no service detour or duplicate runtime');
}
function checkPage(h,l,guide){
 const c=copy[l],u=route(l,guide),title=guide?c.guide:c.title;
 assert(h.includes('<html lang="'+c.lang+'"'),u+' language');
 assert(h.includes('<title>'+esc(title)+' — Zion Tech Group</title>'),u+' translated title');
 assert(h.includes('rel="canonical" href="'+origin+u+'"'),u+' canonical');
 assert(!/http-equiv\s*=\s*["']refresh/i.test(h),u+' must not redirect');
 assert.equal((h.match(/<h1\b/g)||[]).length,1,u+' one h1');
 assert(h.includes('href="/'+l+'/discovery/#dq"'),u+' matching-language Discovery form');
 assert(!h.includes('(Português)'),u+' no cross-language fallback label');
 for(const k of L){assert(h.includes('hreflang="'+copy[k].lang+'" href="'+origin+route(k,guide)+'"'),u+' alternate '+k);}
 assert.equal((h.match(/rel="alternate"/g)||[]).length,6,u+' six alternates');
 if(guide){
  for(const step of c.steps){assert(h.includes(esc(step)),u+' complete translated steps');}
 }else{
  assert.equal((h.match(/<form\b/g)||[]).length,1,u+' working calculator form');
  assert(h.includes('id="finops-scenario-form"'),u+' form identifier');
  for(const id of ['baseline','reduction','recurring','implementation','months']){assert(h.includes('id="'+id+'"'),u+' input '+id);}
  assert(h.includes('id="finops-scenario-result"'),u+' result container');
  assert(h.includes('src="/assets/js/finops-scenario.js"'),u+' calculator script');
  const embedded=h.match(/<script type="application\/json" id="finops-scenario-copy">([\s\S]*?)<\/script>/);
  assert(embedded,u+' localized runtime data');
  assert.deepEqual(JSON.parse(embedded[1]),c,u+' complete runtime translation');
 }
 for(const key of ['limits','method']){assert(h.includes(esc(c[key])),u+' '+key);}
}
function verify(output){
 const dir=path.resolve(output),read=u=>fs.readFileSync(file(dir,u),'utf8');
 const before=new Map(),capture=u=>{const f=file(dir,u);before.set(f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'));};
 capture('/finops-estimator/');
 const alias=read('/finops-estimator/');
 checkLegacyAlias(alias);
 for(const bad of [
  alias.replaceAll(route('en'),'/finops-consulting/'),
  alias.replace('content="0;url='+route('en')+'"','content="0;url=/finops-estimator/"'),
  alias.replace('<html lang="en"','<html lang="pt-BR"'),
  alias.replaceAll('href="'+route('en')+'"','href="/missing-calculator/"')
 ]){assert.throws(()=>checkLegacyAlias(bad));}
 for(const l of L){
  for(const guide of [false,true]){capture(route(l,guide));checkPage(read(route(l,guide)),l,guide);}
  for(const u of ['/'+l+'/',...['roi-calc','sla-calculator','ai-governance-checklist'].map(s=>prefix(l)+s+'/'),prefix(l)+'apps/network-learning-paths.html']){
   capture(u);const h=read(u);
   assert.equal((h.match(/<!--finops-scenario:start-->/g)||[]).length,1,u+' unique promotion');
   assert(h.includes(esc(copy[l].promotion)),u+' promotion in selected language');
   assert(h.includes('href="'+route(l)+'"'),u+' localized estimator link');
  }
 }
 const manifest=JSON.parse(read('/apps/finops-scenario-publication.json'));
 assert.equal(manifest.pages.length,10);assert.equal(manifest.homepages.length,5);assert.equal(manifest.reciprocalPages.length,expectedReciprocalPages);
 assert(fs.statSync(file(dir,'/assets/js/finops-scenario.js')).size>0,'Calculator runtime required');
 // Regression cases: the former title-only fixture and missing runtime controls must fail.
 const good=read(route('en'));
 for(const bad of [
  good.replace(/<form\b[\s\S]*?<\/form>/,''),
  good.replace('id="baseline"','id="missing-baseline"'),
  good.replace('src="/assets/js/finops-scenario.js"','src="/missing.js"'),
  good.replace('<html lang="en"','<html lang="pt-BR"')
 ]){assert.throws(()=>checkPage(bad,'en',false));}
 for(const [f,hash] of before){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),hash,'Validation changed '+f);}
 process.stdout.write('PASS: 10 real FinOps pages, legacy calculator alias, 25 localized promotions, runtime, manifest, 8 negative cases; all artifact bytes preserved.\n');
}
module.exports={verify,checkPage,checkLegacyAlias};
if(require.main===module){verify(process.argv[2]||path.join(root,'out'));}
