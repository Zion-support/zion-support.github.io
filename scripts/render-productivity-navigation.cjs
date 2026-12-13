'use strict';
// Compact homepage navigation reuses reviewed cards; resource pages keep all reciprocal links.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const RELEASE='productivity-navigation-2026-10-14-v1';
const HOME_RELEASE='productivity-home-navigation-2026-10-30-v1';
const slugs=['agent-brief','admissions-essay-reviewer','ai-access-reviewer','ai-email-drafter','ai-meeting-notes-copilot','ai-incident-response'];
const C={
en:{lang:'en',home:'/en/',title:'Choose a productivity or review resource',catalog:'Capabilities and worked example',back:'Return to homepage app paths',nav:'Catalog navigation',note:'Three local browser tools and three manual-review or planning guides. Check capabilities before using fictional or authorized sanitized inputs; no automatic integration, sending or guaranteed outcome.',names:['Agent Brief','Admissions Essay Reviewer','AI Access Reviewer','AI Email Drafter','AI Meeting Notes Copilot','Incident Response']},
pt:{lang:'pt-BR',home:'/pt/',title:'Escolha um recurso de produtividade ou revisão',catalog:'Capacidades e exemplo prático',back:'Voltar aos caminhos de apps na página inicial',nav:'Navegação do catálogo',note:'Três ferramentas locais no navegador e três guias de revisão manual ou planejamento. Confira as capacidades antes de usar dados fictícios ou anonimizados com autorização; sem integração automática, envio ou resultado garantido.',names:['Briefing de agente','Revisão de redações de admissão','Revisão de acessos','Redator de e-mails','Copiloto de atas','Resposta a incidentes']},
es:{lang:'es',home:'/es/',title:'Elija un recurso de productividad o revisión',catalog:'Capacidades y ejemplo práctico',back:'Volver a los recursos de la página de inicio',nav:'Navegación del catálogo',note:'Tres herramientas locales del navegador y tres guías de revisión manual o planificación. Compruebe las capacidades antes de usar datos ficticios o anonimizados con autorización; sin integración automática, envío ni resultado garantizado.',names:['Brief de agente','Revisión de ensayos de admisión','Revisión de accesos','Redactor de correos','Copiloto de notas','Respuesta a incidentes']},
fr:{lang:'fr',home:'/fr/',title:'Choisissez une ressource de productivité ou de relecture',catalog:'Capacités et exemple pratique',back:'Retour aux ressources de la page d’accueil',nav:'Navigation du catalogue',note:'Trois outils locaux dans le navigateur et trois guides de relecture manuelle ou de préparation. Vérifiez les capacités avant d’utiliser des données fictives ou anonymisées et autorisées ; aucune intégration automatique, expédition ni garantie de résultat.',names:['Brief d’agent','Relecture de dossiers d’admission','Revue des accès','Rédacteur de courriels','Copilote de réunion','Réponse aux incidents']},
de:{lang:'de',home:'/de/',title:'Wählen Sie eine Produktivitäts- oder Prüfressource',catalog:'Funktionen und Praxisbeispiel',back:'Zurück zu den App-Pfaden auf der Startseite',nav:'Katalognavigation',note:'Drei lokale Browserwerkzeuge und drei Leitfäden zur manuellen Prüfung oder Planung. Prüfen Sie die Funktionen vor der Nutzung erfundener oder autorisiert anonymisierter Angaben; keine automatische Integration, kein Versand und keine Ergebnisgarantie.',names:['Agentenbriefing','Prüfung von Zulassungsessays','Zugriffsprüfung','E-Mail-Entwurf','Besprechungsnotizen','Incident Response']}
};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const route=(l,s)=>(l==='en'?'/':'/'+l+'/')+s+'/';
const catalogNav=(l,current)=>l==='pt'&&current==='agent-brief'?'/pt/apps-network/#app-agent-brief':'/zion-app-network/CATALOG-NAVIGATION.html#resource-path-'+l;
const disk=(out,u)=>path.join(out,u.replace(/^\//,'')+'index.html');
const re=/<!--productivity-navigation:start-->[\s\S]*?<!--productivity-navigation:end-->/g;
const protectedParts=h=>h.match(/<(form|script)\b[\s\S]*?<\/\1\s*>/gi)||[];
function block(l,current=''){
 const c=C[l];
 const resourceLinks=current?'<ul>'+slugs.map((s,i)=>'<li><a href="'+route(l,s)+'"'+(s===current?' aria-current="page"':'')+'>'+esc(c.names[i])+'</a></li>').join('')+'</ul>':'';
 const compact=current?'':' data-productivity-home-compact="'+HOME_RELEASE+'"';
 return '<!--productivity-navigation:start--><nav data-productivity-navigation="'+RELEASE+'"'+compact+' lang="'+c.lang+'" aria-label="'+esc(c.title)+'" style="clear:both;max-width:1120px;margin:1rem auto;padding:1rem;overflow-wrap:anywhere"><h3>'+esc(c.title)+'</h3><p>'+esc(c.note)+'</p>'+resourceLinks+'<p><a href="/zion-app-network/CATALOG-PRODUCTIVITY-REVIEW.html#'+l+'">'+esc(c.catalog)+'</a> · <a href="'+catalogNav(l,current)+'">'+esc(c.nav)+'</a> · <a href="'+c.home+'#app-paths-home">'+esc(c.back)+'</a></p></nav><!--productivity-navigation:end-->';
}
function assertHomepageCards(section,l){
 const cards=['legacy-three-promo','productivity-incident-home'].map(marker=>{
  const blocks=section.match(new RegExp('<!--'+marker+':start-->[\\s\\S]*?<!--'+marker+':end-->','g'))||[];
  assert.equal(blocks.length,1,'Exactly one reviewed homepage card group '+marker);
  return blocks[0];
 }).join('');
 const links=new Set([...cards.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/gi)].map(m=>m[2]));
 for (const slug of slugs) {
  assert(links.has(route(l,slug)),'Missing homepage resource card destination '+route(l,slug));
 }
}
function transform(before,l,current=''){
 assert(C[l],'Known locale');
 assert.equal((before.match(/<html\b[^>]*\blang=["']([^"']+)["']/i)||[])[1],C[l].lang,'Document locale');
 const blocks=before.match(re)||[];
 assert.equal((before.match(/<!--productivity-navigation:start-->/g)||[]).length,blocks.length,'Unpaired owned start marker');
 assert.equal((before.match(/<!--productivity-navigation:end-->/g)||[]).length,blocks.length,'Unpaired owned end marker');
 assert(blocks.length<=1,'Duplicate owned navigation blocks');
 const base=before.replace(re,'');
 assert(!/\bdata-productivity-navigation\s*=/i.test(base),'Unowned navigation collision');let after;if(current){assert(slugs.includes(current));assert(/<\/body>/i.test(base));after=base.replace(/<\/body>/i,block(l,current)+'</body>');}else{let n=0;after=base.replace(/<!--zion-network-home:start-->[\s\S]*?<!--zion-network-home:end-->/g,s=>{n++;assertHomepageCards(s,l);const p=s.lastIndexOf('</section>');assert(p>=0);return s.slice(0,p)+block(l)+s.slice(p);});assert.equal(n,1,'Exactly one existing homepage network section');}assert.equal(after.replace(re,''),base,'Only owned navigation changes');assert.deepEqual(protectedParts(after),protectedParts(before),'Forms/scripts preserved');assert.equal((after.match(/data-productivity-navigation=/g)||[]).length,1);return after;}
// Validate the whole batch before any writes; this is not a filesystem transaction.
function plan(out='out'){
 const homes=[],pages=[],changes=[],base=fs.realpathSync(out);
 for (const l of Object.keys(C)) {
  for (const slug of ['', ...slugs]) {
   const u=slug?route(l,slug):C[l].home,f=disk(out,u);
   assert(fs.existsSync(f),'Missing maintained route '+u);
   const real=fs.realpathSync(f);
   assert(real.startsWith(base+path.sep),'Maintained route escapes output '+u);
   assert(fs.statSync(f).isFile(),'Maintained route must be a file '+u);
   const before=fs.readFileSync(f,'utf8'),after=transform(before,l,slug);
   assert.equal(transform(after,l,slug),after,'Byte-idempotence '+u);
   changes.push({file:f,real,before,after});
   (slug?pages:homes).push({locale:C[l].lang,path:u,catalog:'/zion-app-network/CATALOG-PRODUCTIVITY-REVIEW.html#'+l,nav:catalogNav(l,slug)});
  }
 }
 const manifestFile=path.join(out,'apps/productivity-navigation-publication.json');
 const parent=path.dirname(manifestFile);
 if (fs.existsSync(parent)) {
  assert(fs.realpathSync(parent).startsWith(base+path.sep),'Manifest directory escapes output');
 }
 if(fs.existsSync(manifestFile)){assert(!fs.lstatSync(manifestFile).isSymbolicLink(),'Manifest must not be a symlink');assert(fs.statSync(manifestFile).isFile(),'Manifest must be a file');}
 const manifest={release:RELEASE,homeRelease:HOME_RELEASE,homes,pages,scope:'Five compact homepage catalog blocks reuse all six reviewed resource cards; 30 resource navigation blocks retain their reciprocal links; the PT Agent Brief catalog link points to the matching localized card. Existing cards, forms, scripts and all bytes outside owned additions preserved.',fullNetworkComplete:false};
 return {changes,manifestFile,manifest};
}
function apply(prepared){
 for(const p of prepared.changes){assert.equal(fs.realpathSync(p.file),p.real,'Route changed after preflight');assert.equal(fs.readFileSync(p.file,'utf8'),p.before,'Input changed after preflight');}
 for (const p of prepared.changes) {
  fs.writeFileSync(p.file,p.after);
 }
 fs.mkdirSync(path.dirname(prepared.manifestFile),{recursive:true});
 fs.writeFileSync(prepared.manifestFile,JSON.stringify(prepared.manifest,null,2)+'\n');
 return prepared.manifest;
}
function run(out = 'out') {
 const manifest = apply(plan(out));
 process.stdout.write('PASS '+RELEASE+': five homepage blocks, 30 reciprocal resource blocks, full-batch preflight, protected forms/scripts and byte-idempotence.\n');
 return manifest;
}
module.exports = {run,plan,apply,transform,block,C,slugs,route,RELEASE,HOME_RELEASE};
if (require.main === module) {
 run(process.argv[2] || 'out');
}
