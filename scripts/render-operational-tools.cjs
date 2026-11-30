'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const roiBaseline=require('./render-roi-baseline.cjs');
const examples=JSON.parse(fs.readFileSync(path.join(__dirname,'..','content','operational-examples.json'),'utf8'));
const out=process.argv[2]||'out',base='https://ziontechgroup.com',version='2026-10-30-operational-tools-v2',copy=JSON.parse(fs.readFileSync('content/operational-tools.json','utf8')),L=['en','pt','es','fr','de'],slugs=['roi-calc','sla-calculator','ai-governance-checklist'];
const prefix=l=>l==='en'?'/':'/'+l+'/',home=l=>'/'+l+'/',discovery=l=>'/'+l+'/discovery/',catalog=l=>prefix(l)+'apps/',guide=l=>prefix(l)+'apps/operational-planning-tools.html';
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const file=r=>path.join(out,r.slice(1)+(r.endsWith('/')?'index.html':'')),write=(r,s)=>{fs.mkdirSync(path.dirname(file(r)),{recursive:true});fs.writeFileSync(file(r),s);};
const manifest={version,pages:[],homepages:[],source:'Local numeric calculators and self-reported controls; no model inference or external submission'};
const rootEnglish=file('/'),rootBefore=fs.existsSync(rootEnglish)?fs.readFileSync(rootEnglish,'utf8'):null;
for(const l of L){const h=fs.readFileSync(file(home(l)),'utf8');assert.equal((h.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)||[])[1],copy[l].lang,'Homepage locale '+l);}

function workedExample(l){
 const e=examples.locales[l];assert(e&&e.steps.length===3&&e.actions.length===3,'Complete worked example '+l);
 const steps=e.steps.map((s,i)=>'<article class="card"><h3>'+esc(s.title)+'</h3><p>'+esc(s.assumptions)+'</p>'+s.formulas.map(f=>'<p><strong>'+esc(f)+'</strong></p>').join('')+'<p>'+esc(s.interpretation)+'</p><a href="'+prefix(l)+slugs[i]+'/">'+esc(s.linkLabel)+'</a></article>').join('');
 const actions=e.actions.map(a=>'<li><h4>'+esc(a.owner)+'</h4><p><strong>'+esc(e.evidenceLabel)+':</strong> '+esc(a.evidence)+'</p><p><strong>'+esc(e.dateLabel)+':</strong> '+esc(a.date)+'</p></li>').join('');
 return '<section id="worked-example" aria-labelledby="worked-example-title" data-operational-example="'+esc(examples.version)+'"><h2 id="worked-example-title">'+esc(e.title)+'</h2><p>'+esc(e.intro)+'</p><div class="ops-grid">'+steps+'</div><h3>'+esc(e.reviewTitle)+'</h3><p>'+esc(e.reviewIntro)+'</p><ol>'+actions+'</ol></section>';
}
function page(l,index){if(index===0){
  return roiBaseline.page(l).replace('<body ', '<body data-operational-tools="'+version+'" ');
}const c=copy[l],route=index===null?guide(l):prefix(l)+slugs[index]+'/',title=index===null?c.guide:c.titles[index],alt=k=>index===null?guide(k):prefix(k)+slugs[index]+'/';const nav='<a href="'+home(l)+'">'+esc(c.home)+'</a> · <a href="'+catalog(l)+'">'+esc(c.network)+'</a> · <a href="'+discovery(l)+'">'+esc(c.discovery)+'</a> · <a href="'+guide(l)+'">'+esc(c.guide)+'</a>';
const languages=L.map(k=>'<a lang="'+copy[k].lang+'" href="'+alt(k)+'"'+(k===l?' aria-current="page"':'')+'>'+({en:'English',pt:'Português',es:'Español',fr:'Français',de:'Deutsch'})[k]+'</a>').join(' · ');
const alternatives=L.map(k=>'<link rel="alternate" hreflang="'+copy[k].lang+'" href="'+base+alt(k)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+base+alt('en')+'">';
const cards=slugs.map((slug,i)=>i===index?'':'<article class="card"><h2>'+esc(c.titles[i])+'</h2><p>'+esc(c.descriptions[i])+'</p><a href="'+prefix(l)+slug+'/">'+esc(c.open)+'</a></article>').join('');
const input=(id,label,value,min,max,step='any')=>'<label for="'+id+'">'+esc(label)+'</label><input id="'+id+'" type="number" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'" required>';
let body=index===null?'<div class="ops-grid">'+cards+'</div>'+workedExample(l):'<p>'+esc(c.descriptions[index])+'</p><form id="ops-form" data-kind="'+['roi','sla','governance'][index]+'">';
if(index===1){
  body+=input('u',c.labels[2],99.9,0,100)+input('d',c.labels[3],30,1,366)+input('f',c.labels[4],1000,0,1e9)+input('p',c.labels[5],5,0,100)+input('a',c.labels[6],1,0,8784);
}
if(index===2){
  body+='<fieldset id="gov-controls"><legend>'+esc(c.titles[2])+'</legend>'+c.controls.map((x,i)=>'<label class="ops-check"><input type="checkbox" id="gov-'+i+'">'+esc(x)+'</label>').join('')+'</fieldset><output id="govscore" aria-live="polite">0 / 10</output>';
}
if(index!==null){
  body+='<button type="submit">'+esc(c.calculate)+'</button></form><h2>'+esc(c.result)+'</h2><div id="ops-result" aria-live="polite" class="card"></div><script id="ops-copy" type="application/json">'+JSON.stringify(c).replace(/</g,'\\u003c')+'</script><script src="/assets/js/operational-tools.js" defer></script>';
}
return '<!doctype html><html lang="'+c.lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Zion Tech Group</title><meta name="description" content="'+esc(index===null?c.intro:c.descriptions[index])+'"><link rel="canonical" href="'+base+route+'">'+alternatives+'<link rel="stylesheet" href="/assets/css/discovery.css"><style>.ops-shell{max-width:1100px;margin:auto;padding:1.2rem}.ops-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1rem}.ops-shell .card{padding:1rem;border:1px solid #64748b;border-radius:12px;margin:1rem 0}.ops-shell nav{display:flex;flex-wrap:wrap;gap:.6rem}.ops-shell label{display:block;margin-top:.8rem}.ops-shell input[type=number]{display:block;max-width:100%;padding:.5rem}.ops-shell .ops-check input{width:auto;margin-right:.5rem}.ops-shell button{padding:.7rem;margin-top:1rem}.ops-shell a:focus-visible,.ops-shell input:focus-visible,.ops-shell button:focus-visible{outline:3px solid #2563eb;outline-offset:3px}.ops-shell dt{font-weight:bold}.ops-shell dd{margin:0 0 .7rem}</style></head><body data-operational-tools="'+version+'"><a class="skip" href="#main">'+esc(c.skip)+'</a><header class="ops-shell"><nav>'+nav+'</nav><p>'+languages+'</p></header><main id="main" tabindex="-1" class="ops-shell"><h1>'+esc(title)+'</h1><p>'+esc(c.intro)+'</p>'+body+'<aside class="card"><p>'+esc(c.limits)+'</p><p>'+esc(c.local)+'</p><p>'+esc(c.method)+'</p></aside><section><h2>'+esc(c.related)+'</h2>'+(index===null?'':'<div class="ops-grid">'+cards+'</div>')+'<p><a href="'+prefix(l)+'apps/finops-scenario-estimator.html">'+esc(c.finops)+'</a> · <a href="'+catalog(l)+'">'+esc(c.network)+'</a></p></section><noscript>'+esc(c.local)+'</noscript></main><footer class="ops-shell">'+nav+'<p><a href="https://github.com/Zion-support/zion-support.github.io/blob/main/scripts/render-operational-tools.cjs">'+esc(c.source)+'</a> · © 2026 Zion Tech Group</p></footer></body></html>';
}
// Preserve the reviewed reciprocal FinOps block when replacing tool placeholders.
// Recreating a calculator must not erase the other release's localized navigation.
function preserveFinopsPromotion(route,html){
 const target=file(route);
 if(!fs.existsSync(target)){
   return html;
 }
 const previous=fs.readFileSync(target,'utf8');
 const fragments=previous.match(/<!--finops-scenario:start-->[\s\S]*?<!--finops-scenario:end-->/g)||[];
 assert(fragments.length<=1,'Ambiguous FinOps promotion '+route);
 return fragments.length?html.replace('</main>',()=>fragments[0]+'</main>'):html;
}
for(const l of L){assert.equal(copy[l].controls.length,10);assert.equal(copy[l].titles.length,3);assert.equal(copy[l].labels.length,7);assert.equal(copy[l].outputs.length,7);for(const index of [null,0,1,2]){const route=index===null?guide(l):prefix(l)+slugs[index]+'/';write(route,index===null?page(l,index):preserveFinopsPromotion(route,page(l,index)));manifest.pages.push(route);}
const f=file(home(l));assert(fs.existsSync(f),'Missing homepage '+l);let h=fs.readFileSync(f,'utf8'),before=[...h.matchAll(/<(form|script)\b[\s\S]*?<\/\1\s*>/gi)].map(m=>m[0]);h=h.replace(/<!--operational-tools:start-->[\s\S]*?<!--operational-tools:end-->/g,'');const c=copy[l],promotion='<!--operational-tools:start--><aside class="card" data-operational-promotion="'+version+'"><h2>'+esc(c.homeTitle)+'</h2><p>'+esc(c.intro)+'</p><p><a href="'+guide(l)+'">'+esc(c.guide)+'</a> · '+slugs.map((s,i)=>'<a href="'+prefix(l)+s+'/">'+esc(c.titles[i])+'</a>').join(' · ')+'</p><p><a href="'+guide(l)+'#worked-example">'+esc(examples.locales[l].openExample)+'</a></p></aside><!--operational-tools:end-->';const anchor=/<\/main\s*>/i.test(h)?/<\/main\s*>/i:/<\/body\s*>/i;assert(anchor.test(h),'Missing homepage content container '+l);h=h.replace(anchor,closing=>promotion+closing);assert.deepEqual([...h.matchAll(/<(form|script)\b[\s\S]*?<\/\1\s*>/gi)].map(m=>m[0]),before,'Homepage forms/scripts changed '+l);fs.writeFileSync(f,h);manifest.homepages.push(home(l));}
const js=fs.readFileSync('public/assets/js/operational-tools.js','utf8');assert(!/fetch\(|XMLHttpRequest|localStorage|sendBeacon/.test(js));write('/assets/js/operational-tools.js',js);write('/apps/operational-tools-publication.json',JSON.stringify(manifest,null,2)+'\n');
// Register newly generated groups before the existing language coverage verifier runs.
const coverage=file('/apps/network-publication-coverage.json');{const report=fs.existsSync(coverage)?JSON.parse(fs.readFileSync(coverage,'utf8')):{scope:'operational-tools-only',groups:[]};for(const p of ['apps/operational-planning-tools.html',...slugs.map(s=>s+'/index.html')]){const row=report.groups.find(g=>g.path===p);if(row){row.available=[...L];row.missing=[];}else {
  report.groups.push({path:p,available:[...L],missing:[]});
}}fs.writeFileSync(coverage,JSON.stringify(report,null,2)+'\n');}
if(rootBefore!==null){
  assert.equal(fs.readFileSync(rootEnglish,'utf8'),rootBefore,'Root English homepage preserved');
}assert.equal(manifest.pages.length,20);assert.equal(manifest.homepages.length,5);console.log('PASS '+version+': 15 local tools, five guides, five homepage promotions; prior homepage forms preserved.');
