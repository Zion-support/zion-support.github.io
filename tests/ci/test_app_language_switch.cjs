'use strict';

// Run directly: node --test tests/ci/test_app_language_switch.cjs.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const ROOT = path.resolve(__dirname, '../..');
const SITE = 'https://ziontechgroup.com';
const CODES = ['en', 'pt', 'es', 'fr', 'de'];
const GENERATOR = 'scripts/generate-apps-network-pages.mjs';
const COPY = 'scripts/apps-network-page-copy.js';
const DATA = 'scripts/apps-network-page-data.js';
const source = (name) => readFileSync(path.join(ROOT, name), 'utf8');

function evaluate(name, bindings, names) {
  // Files use single-line static imports/exports. Supply their real matching
  // data module exports manually; an unexpected module syntax change fails.
  const body = source(name)
    .replace(/^#![^\n]*\n/, '')
    .replace(/^import .*;\n/gm, '')
    .replace(/^export \{[^\n]*\};\n/gm, '')
    .replace(/^export const /gm, 'const ')
    .replaceAll('fileURLToPath(import.meta.url)', 'filename');
  return runInNewContext(body + '\n;({' + names.join(',') + '})', {
    ...bindings,
    filename: path.join(ROOT, name),
    path,
  }, { filename: name, timeout: 5000 });
}

function generateInMemory() {
  const { APPS, RELATED_CATALOG } = evaluate(COPY, {}, ['APPS', 'RELATED_CATALOG']);
  const { LANGS, GROUP_LABEL, T } = evaluate(DATA, {}, ['LANGS', 'GROUP_LABEL', 'T']);
  const pages = new Map();
  const fs = {
    readdirSync: () => [],
    existsSync: () => true,
    mkdirSync: () => {},
    writeFileSync(file, html) { pages.set(path.relative(ROOT, file), html); },
  };
  evaluate(GENERATOR, {
    APPS, RELATED_CATALOG, LANGS, GROUP_LABEL, T, fs,
    console: { log: () => {} },
  }, []);
  return { slugs: Array.from(APPS, (app) => app.slug), pages };
}

function appPath(locale, slug) {
  return `/${locale === 'en' ? '' : locale + '/'}${slug}/`;
}

function attribute(tag, name) {
  const match = tag.match(new RegExp('\\s' + name + '="([^"]*)"'));
  return match ? match[1] : null;
}

function assertLanguageSwitch(html, locale, slug) {
  const contexts = [...html.matchAll(/<(nav|div)\b[^>]*\bclass="langs"[^>]*>([\s\S]*?)<\/\1>/g)];
  assert.deepEqual(contexts.map((m) => m[1]), ['nav', 'div'],
    `${locale}/${slug}: header and footer switchers`);
  const expected = CODES.map((code) => [
    code, SITE + appPath(code, slug), code === locale ? 'true' : null,
  ]);
  for (const [, group, body] of contexts) {
    const links = [...body.matchAll(/<a\b[^>]*>/g)].map(([a]) => [
      attribute(a, 'hreflang'), attribute(a, 'href'), attribute(a, 'aria-current'),
    ]);
    assert.deepEqual(links, expected, `${locale}/${slug}: exact ${group} language URLs`);
  }
}

test('every generated app switch links to five exact app variants', (t) => {
  const { slugs, pages } = generateInMemory();
  assert.ok(slugs.length > 0);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) {
    for (const locale of CODES) {
      const file = `public${appPath(locale, slug)}index.html`;
      assert.ok(pages.has(file), file);
      assertLanguageSwitch(pages.get(file), locale, slug);
    }
  }
  t.diagnostic(`Verified ${slugs.length * CODES.length} generated variants.`);
});

test('the five committed Cloud Waste pilot pages preserve all language links', () => {
  for (const locale of CODES) {
    assertLanguageSwitch(source(`public${appPath(locale, 'cloud-waste')}index.html`),
      locale, 'cloud-waste');
  }
});
