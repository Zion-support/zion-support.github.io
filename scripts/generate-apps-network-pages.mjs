#!/usr/bin/env node
/**
 * Zion Apps Network — static page generator.
 *
 * Emits one consistent, interlinked app page per app in every available
 * language (EN, PT-BR, ES, FR, DE) into public/, plus a dedicated sitemap.
 * public/ is the source of truth for GitHub Pages: scripts/prepare-pages-out.sh
 * copies it verbatim into the Pages artifact.
 *
 *   node scripts/generate-apps-network-pages.mjs
 *
 * Idempotent and offline: re-running rewrites the same files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPS, RELATED_CATALOG } from './apps-network-page-copy.js';
import { LANGS, GROUP_LABEL, T } from './apps-network-page-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const SITE = 'https://ziontechgroup.com';

const css = `
:root{--bg:#0b1220;--card:#121a2b;--ink:#e8eef8;--muted:#9aa8bd;--line:#243049;--accent:#7dd3fc;--brand:#a78bfa}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6}
a{color:var(--accent);text-decoration:none}a:hover{color:#a5d7ff;text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px 72px}
.skip{position:absolute;left:-9999px;top:0;background:var(--accent);color:#042033;padding:8px 14px;z-index:10}
.skip:focus{left:8px;top:8px}
header.site{border-bottom:1px solid var(--line);background:rgba(11,18,32,.92)}
header.site .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:14px;padding-bottom:14px;flex-wrap:wrap}
.brand{color:var(--ink);font-weight:700;letter-spacing:-.01em}
.brand span{color:var(--brand)}
.langs{display:flex;flex-wrap:wrap;gap:6px;font-size:.8rem}
.langs a{color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:3px 10px}
.langs a[aria-current="true"]{color:#042033;background:var(--accent);border-color:var(--accent);font-weight:700}
.hero{padding:56px 0 40px;background:radial-gradient(ellipse at top,rgba(167,139,250,.16),transparent 60%)}
.chip{display:inline-block;font-size:.72rem;text-transform:uppercase;letter-spacing:.14em;color:var(--brand);border:1px solid rgba(167,139,250,.4);border-radius:999px;padding:4px 12px;margin-bottom:16px}
.hero h1{font-size:clamp(2rem,5vw,3rem);line-height:1.1;margin:0 0 14px;letter-spacing:-.02em}
.lede{color:var(--muted);font-size:1.12rem;max-width:46rem;margin:0 0 26px}
.cta-row{display:flex;flex-wrap:wrap;gap:12px}
.btn{display:inline-block;background:linear-gradient(90deg,#7c3aed,#ec4899);color:#fff;font-weight:700;padding:12px 20px;border-radius:10px}
.btn.alt{background:transparent;border:1px solid var(--line);color:var(--ink)}
section{padding:44px 0;border-top:1px solid var(--line)}
h2{font-size:1.5rem;margin:0 0 18px;letter-spacing:-.01em}
h3{font-size:1.05rem;margin:0 0 6px}
p{margin:0 0 14px}
ul.feat{list-style:none;padding:0;margin:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
ul.feat li{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
ul.feat li strong{display:block;color:var(--ink);margin-bottom:4px}
ul.feat li span{color:var(--muted);font-size:.9rem}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;display:block;color:inherit}
.card:hover{border-color:rgba(167,139,250,.5)}
.card .g{font-size:.7rem;text-transform:uppercase;letter-spacing:.12em;color:var(--brand);margin-bottom:6px}
.card p{color:var(--muted);font-size:.88rem;margin:0}
.note{color:var(--muted);font-size:.9rem;max-width:46rem}
.badges{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.badge{font-size:.78rem;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:5px 12px}
footer{margin-top:12px;border-top:1px solid var(--line);padding-top:20px;color:var(--muted);font-size:.85rem}
footer .wrap{display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;padding-top:18px;padding-bottom:18px}
footer a{color:var(--muted)}
@media(max-width:640px){.hero{padding:40px 0 28px}section{padding:32px 0}}
`;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function relatedCopy(card, lang) {
  // Only translate generator-owned cards that already link to this locale.
  // External catalog entries and intentional English fallbacks keep their copy.
  if (lang.code === 'en' || card.href !== `/${lang.prefix}${card.slug}/`) {
    return card;
  }
  const app = APPS.find((entry) => entry.slug === card.slug);
  if (!app) {
    return card;
  }
  return {
    ...card,
    name: app.name[lang.code] ?? card.name,
    description: app.description[lang.code] ?? card.description,
  };
}

function pageUrl(lang, slug) {
  return lang.prefix ? `${SITE}/${lang.prefix}${slug}/` : `${SITE}/${slug}/`;
}

/** Slugs that are guaranteed to resolve after a deploy: the pages generated by
 * this script plus anything already committed under public/. */
const AVAILABLE = new Set(
  APPS.map((a) => a.slug).concat(
    fs
      .readdirSync(PUBLIC, { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(PUBLIC, e.name, 'index.html')))
      .map((e) => e.name)
  )
);

/** Same-domain pages used to top up the related grid when an app has few
 * resolvable siblings. Chosen because they ship in public/ and stay put. */
const FILLER_SLUGS = [
  'roi-calc',
  'finops-estimator',
  'sla-calculator',
  'ai-governance-checklist',
  'stack-audit',
  'agent-brief',
  'zion-ai-help-desk',
  'ai-customer-support-pro',
  'zion-performance-monitor',
  'zion-lead-magnet',
  'zion-security-shield',
];

function relatedFor(app, lang = LANGS[0]) {
  const out = [];
  const seen = new Set([app.slug]);
  const hrefFor = (slug) =>
    lang.code !== 'en' && (APPS.some((entry) => entry.slug === slug) || fs.existsSync(path.join(PUBLIC, lang.prefix, slug, 'index.html')))
      ? `/${lang.prefix}${slug}/`
      : `/${slug}/`;
  const push = (slug, meta) => {
    if (seen.has(slug) || !AVAILABLE.has(slug)) {
      return;;
    }
    seen.add(slug);
    out.push({ ...meta, href: hrefFor(slug) });
  };
  for (const slug of app.related) {
    const mine = APPS.find((a) => a.slug === slug);
    if (mine) {
      push(slug, { slug, name: mine.name[lang.code], href: `/${slug}/`, group: mine.group, description: mine.description[lang.code] });
      continue;
    }
    const known = RELATED_CATALOG.find((r) => r.slug === slug);
    if (known) {
      push(slug, known);;
    }
  }
  for (const slug of FILLER_SLUGS) {
    if (out.length >= 4) {
      break;;
    }
    const mine = APPS.find((a) => a.slug === slug);
    if (mine) {
      push(slug, { slug, name: mine.name[lang.code], href: `/${slug}/`, group: mine.group, description: mine.description[lang.code] });
      continue;
    }
    const known = RELATED_CATALOG.find((r) => r.slug === slug);
    if (known) {
      push(slug, known);;
    }
  }
  return out.slice(0, 6);
}

function langSwitch(current, slug) {
  return LANGS.map((l) => {
    const href = pageUrl(l, slug);
    const currentAttr = l.code === current.code ? ' aria-current="true"' : '';
    return `<a href="${href}"${currentAttr} hreflang="${l.code}">${l.code.toUpperCase()}</a>`;
  }).join('');
}

function hreflangBlock(app) {
  return LANGS.map((l) => {
    const href = pageUrl(l, app.slug);
    return `  <link rel="alternate" hreflang="${l.code}" href="${href}">`;
  }).join('\n') + `\n  <link rel="alternate" hreflang="x-default" href="${pageUrl(LANGS[0], app.slug)}">`;
}

function renderPage(app, lang) {
  const t = T[lang.code];
  const groupLabel = GROUP_LABEL[lang.code][app.group] || app.group;
  const canonical = pageUrl(lang, app.slug);
  const related = relatedFor(app, lang);
  const relatedCards = related
    .map((card) => relatedCopy(card, lang))
    .map(
      (r) => `<a class="card" href="${r.href}">
  <div class="g">${esc(GROUP_LABEL[lang.code][r.group] || r.group)}</div>
  <h3>${esc(r.name)}</h3>
  <p>${esc(r.description)}</p>
</a>`
    )
    .join('\n');

  const features = app.features[lang.code]
    .map((f) => `<li><strong>${esc(f)}</strong></li>`)
    .join('\n');

  const useCases = app.useCases[lang.code]
    .map((u) => `<li><strong>${esc(u)}</strong></li>`)
    .join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name[lang.code],
    applicationCategory: 'BusinessApplication',
    inLanguage: lang.htmlLang,
    url: canonical,
    description: app.description[lang.code],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isPartOf: { '@type': 'CollectionPage', name: 'Zion Apps Network', url: `${SITE}/apps-network/` },
  };

  return `<!DOCTYPE html>
<html lang="${lang.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(app.name[lang.code])} · Zion Tech Group</title>
<meta name="description" content="${esc(app.description[lang.code])}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonical}">
${hreflangBlock(app)}
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>${css}</style>
</head>
<body>
<a class="skip" href="#main">${lang.code === 'en' ? 'Skip to content' : lang.code === 'pt' ? 'Pular para o conteúdo' : lang.code === 'es' ? 'Saltar al contenido' : lang.code === 'fr' ? 'Aller au contenu' : 'Zum Inhalt springen'}</a>
<header class="site">
  <div class="wrap">
    <a class="brand" href="${lang.prefix ? `/${lang.prefix}` : '/'}">Zion <span>Apps Network</span></a>
    <nav class="langs" aria-label="${esc(t.langSwitch)}">${langSwitch(lang, app.slug)}</nav>
  </div>
</header>
<main id="main">
  <div class="wrap">
    <div class="hero">
      <span class="chip">${esc(groupLabel)}</span>
      <h1>${esc(app.name[lang.code])}</h1>
      <p class="lede">${esc(app.tagline[lang.code])}</p>
      <div class="cta-row">
        <a class="btn" href="/${lang.code}/discovery/">${esc(t.ctaPrimary)}</a>
        <a class="btn alt" href="/pricing/">${esc(t.ctaSecondary)}</a>
      </div>
      <div class="badges">
        <span class="badge">● ${esc(t.free)}</span>
        <span class="badge">${esc(t.noCard)}</span>
        <span class="badge">${esc(t.interlinked)}</span>
      </div>
    </div>

    <section id="what">
      <h2>${esc(t.whatItDoes)}</h2>
      <p class="note">${esc(app.description[lang.code])}</p>
    </section>

    <section id="capabilities">
      <h2>${esc(t.capabilities)}</h2>
      <ul class="feat">
${features}
      </ul>
    </section>

    <section id="when">
      <h2>${esc(t.whenToUse)}</h2>
      <ul class="feat">
${useCases}
      </ul>
    </section>

    <section id="related">
      <h2>${esc(t.related)}</h2>
      <p class="note">${esc(t.relatedHint)}</p>
      <div class="grid">
${relatedCards}
      </div>
    </section>

    <section id="cta">
      <h2>${esc(t.ctaTitle)}</h2>
      <p class="note">${esc(t.ctaBody)}</p>
      <div class="cta-row">
        <a class="btn" href="/${lang.code}/discovery/">${esc(t.ctaPrimary)}</a>
        <a class="btn alt" href="/${lang.prefix}apps-network/">${esc(t.hubLink)}</a>
      </div>
    </section>
  </div>
</main>
<footer>
  <div class="wrap">
    <div>Zion Apps Network · <a href="${lang.prefix ? `/${lang.prefix}` : '/'}">Zion Tech Group</a></div>
    <div class="langs">${langSwitch(lang, app.slug)}</div>
  </div>
</footer>
</body>
</html>
`;
}

function write(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents, 'utf8');
}

const written = [];
for (const app of APPS) {
  for (const lang of LANGS) {
    const rel = path.join(lang.prefix, app.slug, 'index.html');
    write(path.join(PUBLIC, rel), renderPage(app, lang));
    written.push(`public/${rel}`);
  }
}

// Localized index pages for the new apps, so every language has a real landing
// page under /<lang>/apps-network/ that interlinks back into the network.
for (const lang of LANGS) {
  if (lang.code === 'en') {
    continue;;
  }
  const t = T[lang.code];
  const cards = APPS.map((app) => {
    const related = relatedFor(app, lang)
      .slice(0, 3)
      .map((card) => relatedCopy(card, lang))
      .map((r) => `<li><a href="${r.href}">${esc(r.name)}</a></li>`)
      .join('');
    return `<div class="card">
  <div class="g">${esc(GROUP_LABEL[lang.code][app.group] || app.group)}</div>
  <h3><a href="/${lang.prefix}${app.slug}/">${esc(app.name[lang.code])}</a></h3>
  <p>${esc(app.tagline[lang.code])}</p>
  <ul class="rel">${related}</ul>
</div>`;
  }).join('\n');
  const canonical = `${SITE}/${lang.prefix}apps-network/`;
  const html = `<!DOCTYPE html>
<html lang="${lang.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Zion Apps Network — ${esc(lang.name)} · Zion Tech Group</title>
<meta name="description" content="${esc(lang.name)} — ${APPS.length} ${esc(t.related.toLowerCase())}.">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonical}">
${hreflangBlock({ slug: 'apps-network' })}
<style>${css}</style>
</head>
<body>
<header class="site">
  <div class="wrap">
    <a class="brand" href="/${lang.prefix}">Zion <span>Apps Network</span></a>
    <nav class="langs" aria-label="${esc(t.langSwitch)}">${langSwitch(lang, 'apps-network')}</nav>
  </div>
</header>
<main id="main">
  <div class="wrap">
    <div class="hero">
      <span class="chip">Zion Apps Network</span>
      <h1>Zion Apps Network</h1>
      <p class="lede">${APPS.length} ${lang.code === 'pt' ? 'aplicativos publicados em cinco idiomas, todos interligados.' : lang.code === 'es' ? 'aplicaciones publicadas en cinco idiomas, todas interconectadas.' : lang.code === 'fr' ? 'applications publiées en cinq langues, toutes interconnectées.' : 'Apps in fünf Sprachen veröffentlicht und alle vernetzt.'}</p>
      <div class="cta-row">
        <a class="btn" href="/${lang.code}/discovery/">${esc(t.ctaPrimary)}</a>
        <a class="btn alt" href="/${lang.prefix}apps/">${esc(t.allApps)}</a>
      </div>
    </div>
    <section id="apps">
      <h2>${esc(t.allApps)}</h2>
      <div class="grid">
${cards}
      </div>
    </section>
  </div>
</main>
<footer>
  <div class="wrap">
    <div>Zion Apps Network · <a href="/${lang.prefix}">Zion Tech Group</a></div>
  </div>
</footer>
</body>
</html>
`;
  write(path.join(PUBLIC, lang.prefix, 'apps-network', 'index.html'), html);
  written.push(`public/${lang.prefix}apps-network/index.html`);
}

// Dedicated sitemap for the generated app pages, referenced from sitemap.xml.
const sitemapUrls = [];
for (const app of APPS) {
  for (const lang of LANGS) {
    sitemapUrls.push(`  <url><loc>${pageUrl(lang, app.slug)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`);
  }
}
for (const lang of LANGS) {
  const base = lang.prefix ? `${SITE}/${lang.prefix}` : `${SITE}/`;
  sitemapUrls.push(`  <url><loc>${base}apps-network/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
}
write(
  path.join(PUBLIC, 'apps-network-sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated by scripts/generate-apps-network-pages.mjs — do not edit by hand. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`
);

console.log(`Wrote ${written.length} app pages + apps-network-sitemap.xml`);
