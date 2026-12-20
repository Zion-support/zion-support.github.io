'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.argv[2]||'out',version='2026-10-09-finops-scenario-v1',base='https://ziontechgroup.com';
const copy=JSON.parse(fs.readFileSync('content/finops-scenario.json','utf8')),common=JSON.parse(fs.readFileSync('content/operational-tools.json','utf8')),L=['en','pt','es','fr','de'];
const prefix=l=>l==='en'?'/':'/'+l+'/',home=l=>'/'+l+'/',route=(l,guide=false)=>prefix(l)+'apps/finops-'+(guide?'pilot-guide':'scenario-estimator')+'.html';
const file=u=>path.join(out,u.slice(1)+(u.endsWith('/')?'index.html':'')),exists=u=>fs.existsSync(file(u)),write=(u,s)=>{fs.mkdirSync(path.dirname(file(u)),{recursive:true});fs.writeFileSync(file(u),s);};
const htmlEntities = new Map([['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;']]);
const esc = s => String(s).replace(/[&<>"']/g, x => htmlEntities.get(x));
const names={en:'English',pt:'Português',es:'Español',fr:'Français',de:'Deutsch'};
const css='.finops-shell{max-width:1100px;margin:auto;padding:24px;box-sizing:border-box;overflow-wrap:anywhere}.finops-shell *, .finops-promotion *{box-sizing:border-box;min-width:0}.finops-shell nav{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}.finops-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}.finops-shell .card,.finops-promotion{padding:20px;border:1px solid #64748b;border-radius:12px;margin:16px 0}.finops-shell input{display:block;width:100%;max-width:100%;padding:10px;margin:6px 0 14px}.finops-shell button{padding:12px;margin:12px 0}.finops-shell a:focus-visible,.finops-shell input:focus-visible,.finops-shell button:focus-visible{outline:3px solid #2563eb;outline-offset:3px}.finops-shell dt{font-weight:bold}.finops-shell dd{margin:0 0 12px}.finops-promotion{overflow-wrap:anywhere}';
const defaultBaselineCost = 10_000;
const defaultReductionPercent = 15;
const defaultRecurringCost = 200;
const defaultImplementationCost = 3_000;
const defaultScenarioValues = [defaultBaselineCost, defaultReductionPercent, defaultRecurringCost, defaultImplementationCost, 12];
const maxReductionPercent = 100;
const maxProjectionMonths = 120;
const maxMonetaryAmount = 1e9;
const peers=['roi-calc','sla-calculator','ai-governance-checklist'];
const manifest={version,scope:'Five local calculators and five guides; no provider integrations or full-network completeness claim.',pages:[],homepages:[],reciprocalPages:[]};
function nav(l){const c=copy[l],n=common[l];return '<nav aria-label="'+esc(n.network)+'"><a href="'+home(l)+'">'+esc(n.home)+'</a><a href="'+prefix(l)+'apps-network-showcase/">'+esc(n.network)+'</a><a href="/'+l+'/discovery/#dq" hreflang="'+copy[l].lang+'">'+esc(n.discovery)+'</a><a href="'+route(l)+'">'+esc(c.title)+'</a><a href="'+route(l,true)+'">'+esc(c.guide)+'</a></nav>';}
function page(l,guide){const c=copy[l],n=common[l],u=route(l,guide),title=guide?c.guide:c.title;
 const alts=L.map(k=>'<link rel="alternate" hreflang="'+copy[k].lang+'" href="'+base+route(k,guide)+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+base+route('en',guide)+'">';
 const languages=L.map(k=>'<a lang="'+copy[k].lang+'" href="'+route(k,guide)+'"'+(k===l?' aria-current="page"':'')+'>'+names[k]+'</a>').join(' · ');
 const inputs=['baseline','reduction','recurring','implementation','months'].map((id,i)=>'<label for="'+id+'">'+esc(c.labels[i])+'</label><input id="'+id+'" type="number" value="'+defaultScenarioValues[i]+'" min="'+(i===4?1:0)+'" max="'+(i===1?maxReductionPercent:i===4?maxProjectionMonths:maxMonetaryAmount)+'" step="'+(i===4?1:'any')+'" required>');
 const body=guide?'<ol>'+c.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p><a href="'+route(l)+'">'+esc(c.calculate)+'</a></p>':'<form id="finops-scenario-form"><div class="finops-grid">'+inputs.map(s=>'<div>'+s+'</div>').join('')+'</div><button type="submit">'+esc(c.calculate)+'</button></form><div class="card" id="finops-scenario-result" aria-live="polite"></div><script type="application/json" id="finops-scenario-copy">'+JSON.stringify(c).replace(/</g,'\\u003c')+'</script><script src="/assets/js/finops-scenario.js" defer></script>';
 return '<!doctype html><html lang="'+c.lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' — Zion Tech Group</title><meta name="description" content="'+esc(c.intro)+'"><link rel="canonical" href="'+base+u+'">'+alts+'<link rel="stylesheet" href="/assets/css/discovery.css"><style>'+css+'</style></head><body data-finops-scenario="'+version+'"><div class="finops-shell"><a href="#main">'+esc(n.skip)+'</a>'+nav(l)+'<nav aria-label="'+esc(n.network)+'">'+languages+'</nav><main id="main"><h1>'+esc(title)+'</h1><p>'+esc(c.intro)+'</p>'+body+'<section class="card"><p>'+esc(c.limits)+'</p><p>'+esc(c.method)+'</p></section><section>'+c.faq.map(([q,a])=>'<h2>'+esc(q)+'</h2><p>'+esc(a)+'</p>').join('')+'</section><section class="card"><nav>'+peers.map((s,i)=>'<a href="'+prefix(l)+s+'/">'+esc(n.titles[i])+'</a>').join('')+'</nav><a href="'+prefix(l)+'apps/network-learning-paths.html">'+esc(n.network)+'</a></section></main><footer>'+nav(l)+'<a href="https://github.com/Zion-support/zion-support.github.io/blob/main/scripts/render-finops-scenario.cjs">'+esc(n.source)+'</a></footer></div></body></html>';
}
function promote(u,l,isHome=false){assert(exists(u),'Missing reciprocal page '+u);let h=fs.readFileSync(file(u),'utf8'),forms=[...h.matchAll(/<form\b[\s\S]*?<\/form>/gi)].map(m=>m[0]);h=h.replace(/<!--finops-scenario:start-->[\s\S]*?<!--finops-scenario:end-->/g,'');h=h.replace(new RegExp('\\s*data-finops-promotion="'+version+'"','g'),'');const c=copy[l],block='<!--finops-scenario:start--><aside class="card finops-promotion" data-finops-promotion="'+version+'"><h2>'+esc(c.promotion)+'</h2><p>'+esc(c.intro)+'</p><p><a href="'+route(l)+'">'+esc(c.title)+'</a> · <a href="'+route(l,true)+'">'+esc(c.guide)+'</a></p></aside><!--finops-scenario:end-->';assert(/<\/main>|<\/body>/i.test(h));h=h.replace(/<\/main>|<\/body>/i,x=>block+x);assert.deepEqual([...h.matchAll(/<form\b[\s\S]*?<\/form>/gi)].map(m=>m[0]),forms,'Existing forms changed '+u);write(u,h);(isHome?manifest.homepages:manifest.reciprocalPages).push(u);}
// Repair only the reciprocal tool promotions after another renderer rebuilds
// a calculator. Preserve tool forms/scripts and all other output routes.
if(process.argv.includes('--tool-promotions-only')){
 for(const l of L){for(const slug of peers){
  const u=prefix(l)+slug+'/',target=route(l);
  assert(exists(u),'Missing reciprocal page '+u);
  const before=fs.readFileSync(file(u),'utf8');
  const protectedParts=h=>h.match(/<(form|script)\b[\s\S]*?<\/\1>/gi)||[];
  const owned=/<!--finops-scenario:start-->[\s\S]*?<!--finops-scenario:end-->/g;
  const matches=[...before.matchAll(owned)];
  assert(matches.length<=1,'Duplicate FinOps promotion '+u);
  const destinations=h=>[...h.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>/g)].filter(m=>m[1]===target).length;
  const existing=destinations(before.replace(owned,''));
  assert(existing<=1,'Duplicate native FinOps destination '+u);
  const c=copy[l],estimator=existing?esc(c.title):'<a href="'+target+'">'+esc(c.title)+'</a>';
  const block='<!--finops-scenario:start--><aside class="card finops-promotion" data-finops-promotion="'+version+'"><h2>'+esc(c.promotion)+'</h2><p>'+esc(c.intro)+'</p><p>'+estimator+' · <a href="'+route(l,true)+'">'+esc(c.guide)+'</a></p></aside><!--finops-scenario:end-->';
  assert(/<\/main>|<\/body>/i.test(before),'Missing insertion anchor '+u);
  const after=matches.length?before.replace(owned,()=>block):before.replace(/<\/main>|<\/body>/i,closing=>block+closing);
  assert.equal(destinations(after),1,'Unique local FinOps destination '+u);
  assert.deepEqual(protectedParts(after),protectedParts(before),'Existing forms/scripts changed '+u);
  write(u,after);
 }}
 process.stdout.write('PASS fifteen localized FinOps tool promotions; existing forms/scripts and other pages preserved.\n');
}else{
for(const l of L){assert.equal(copy[l].labels.length,5);assert.equal(copy[l].outputs.length,4);for(const g of [false,true]){write(route(l,g),page(l,g));manifest.pages.push(route(l,g));}promote(home(l),l,true);for(const slug of peers){promote(prefix(l)+slug+'/',l);}const learning=prefix(l)+'apps/network-learning-paths.html';promote(learning,l);let h=fs.readFileSync(file(learning),'utf8');h=h.replace(/<style id="finops-mobile-fix">[\s\S]*?<\/style>/g,'').replace('</head>','<style id="finops-mobile-fix">*{box-sizing:border-box}main,nav,.grid,.card{min-width:0;max-width:100%;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:12px}.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}main{width:100%;padding:24px}.card{min-width:0}img,input{max-width:100%}</style></head>');write(learning,h);}
write('/assets/js/finops-scenario.js',fs.readFileSync('public/assets/js/finops-scenario.js','utf8'));
write('/apps/finops-scenario-publication.json',JSON.stringify(manifest,null,2)+'\n');
const coverage=file('/apps/network-publication-coverage.json');if(fs.existsSync(coverage)){const report=JSON.parse(fs.readFileSync(coverage,'utf8'));for(const p of ['apps/finops-scenario-estimator.html','apps/finops-pilot-guide.html']){report.groups=report.groups.filter(g=>g.path!==p);report.groups.push({path:p,available:L,missing:[]});}report.groups.sort((a,b)=>a.path.localeCompare(b.path));report.fiveLanguageGroups=report.groups.filter(g=>g.missing.length===0).length;report.translationGapGroups=report.groups.filter(g=>g.missing.length>0).length;report.finopsScenarioRelease=version;fs.writeFileSync(coverage,JSON.stringify(report,null,2)+'\n');}
require('./test-finops-scenario.cjs').verify(out);
process.stdout.write('PASS '+version+': 10 translated pages, 5 homepage promotions and 20 reciprocal links; legacy redirect preserved.\n');

}
