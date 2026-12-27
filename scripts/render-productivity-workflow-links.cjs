'use strict';
// Additive catalog links inside existing homepage network promotions.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const RELEASE='productivity-workflow-2026-10-12-v1';
const C={
 en:{home:'/en/',lang:'en',label:'Try the reviewed productivity workflow',text:'Meeting recap → agent brief → email draft → human review. Three local browser tools, manually connected; no automatic sending or guaranteed savings.'},
 pt:{home:'/pt/',lang:'pt-BR',label:'Experimente o fluxo de produtividade com revisão',text:'Resumo de reunião → briefing de agente → rascunho de e-mail → revisão humana. Três ferramentas locais, conectadas manualmente; sem envio automático ou economia garantida.'},
 es:{home:'/es/',lang:'es',label:'Pruebe el flujo de productividad con revisión',text:'Resumen de reunión → brief de agente → borrador de correo → revisión humana. Tres herramientas locales, conectadas manualmente; sin envío automático ni ahorro garantizado.'},
 fr:{home:'/fr/',lang:'fr',label:'Essayez le parcours de productivité avec relecture',text:'Synthèse de réunion → brief d’agent → brouillon de courriel → relecture humaine. Trois outils locaux, reliés manuellement ; aucun envoi automatique ni économie garantie.'},
 de:{home:'/de/',lang:'de',label:'Testen Sie den geprüften Produktivitätsablauf',text:'Besprechungsnotizen → Agentenbriefing → E-Mail-Entwurf → menschliche Prüfung. Drei lokale Werkzeuge, manuell verbunden; kein automatischer Versand und keine garantierte Ersparnis.'}
};
const START='<!--productivity-workflow-link:start-->',END='<!--productivity-workflow-link:end-->';
const re=/<!--productivity-workflow-link:start-->[\s\S]*?<!--productivity-workflow-link:end-->/g;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const disk=(out,u)=>path.join(out,u.replace(/^\//,'')+'index.html');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function block(l){const c=C[l],url='/zion-app-network/CATALOG-PRODUCTIVITY-REVIEW.html#workflow-'+l;return START+'<p class="productivity-workflow-link" data-productivity-workflow="'+RELEASE+'" lang="'+c.lang+'"><a href="'+url+'">'+esc(c.label)+'</a><br>'+esc(c.text)+'</p>'+END;}
function transform(before, locale) {
  assert(C[locale], 'Known locale');
  const base = before.replace(re, '');
  const link = block(locale);
  let matchingSections = 0;
  const result = base.replace(/<!--zion-network-home:start-->[\s\S]*?<!--zion-network-home:end-->/g, section => {
    matchingSections++;
    const position = section.lastIndexOf('</section>');
    assert(position >= 0, 'Existing network section closing tag');
    assert(!/<form\b/i.test(link), 'No new form');
    return section.slice(0, position) + link + section.slice(position);
  });
  assert.equal(matchingSections, 1, 'Exactly one existing network promotion');
  assert.equal(result.replace(re, ''), base, 'Only owned addition changes');
  assert.equal((result.match(/data-productivity-workflow=/g) || []).length, 1, 'One catalog link');

  for (const tag of ['form', 'script']) {
    const pattern = new RegExp('<' + tag + '\\b[\\s\\S]*?<\\/' + tag + '>', 'gi');
    assert.deepEqual(result.match(pattern) || [], before.match(pattern) || [], tag + ' preserved');
  }
  return result;
}

function run(out = 'out') {
  const homes = [];
  for (const locale of Object.keys(C)) {
    const home = C[locale];
    const file = disk(out, home.home);
    assert(fs.existsSync(file), 'Existing homepage ' + file);
    const before = fs.readFileSync(file, 'utf8');
    const after = transform(before, locale);
    assert.equal(transform(after, locale), after, 'Byte-idempotent ' + locale);
    fs.writeFileSync(file, after);
    homes.push({
      locale: home.lang,
      path: home.home,
      target: '/zion-app-network/CATALOG-PRODUCTIVITY-REVIEW.html#workflow-' + locale,
      blockSha256: hash(block(locale))
    });
  }
  const navigation = require('./render-productivity-navigation.cjs').run(out);
  const manifest = {
    release: RELEASE,
    navigationRelease: navigation.release,
    homes,
    scope: 'Five localized catalog links inside existing homepage network sections. Manual worked workflow in one five-language catalog; no app runtime, forms, prices or recipients changed.',
    fullNetworkComplete: false
  };
  const file = path.join(out, 'apps/productivity-workflow-links-release.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  process.stdout.write('PASS ' + RELEASE + ': five existing-homepage links, preserved forms/scripts and exact idempotence.\n');
  return manifest;
}

module.exports = { run, transform, block, C, RELEASE };
if (require.main === module) {
  run(process.argv[2] || 'out');
}
