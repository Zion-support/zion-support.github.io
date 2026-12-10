'use strict';

// Run with: node --test tests/ci/test_app_related_localized_copy.cjs
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const ROOT = path.resolve(__dirname, '../..');
const COPY = 'scripts/apps-network-page-copy.js';
const DATA = 'scripts/apps-network-page-data.js';
const GENERATOR = 'scripts/generate-apps-network-pages.mjs';

function evaluate(file, bindings, exports) {
  const filename = path.join(ROOT, file);
  const script = readFileSync(filename, 'utf8')
    .replace(/^#![^\n]*\n/, '')
    .replace(/^import .*;\n/gm, '')
    .replace(/^export \{[^\n]*\};\n/gm, '')
    .replace(/^export const /gm, 'const ')
    .replaceAll('fileURLToPath(import.meta.url)', 'filename');
  return runInNewContext(script + '\n;({' + exports.join(',') + '})', {
    ...bindings, filename, path,
  }, { filename, timeout: 5000 });
}

function generate(missing = null) {
  const { APPS, RELATED_CATALOG } = evaluate(COPY, {}, ['APPS', 'RELATED_CATALOG']);
  const { LANGS, GROUP_LABEL, T } = evaluate(DATA, {}, ['LANGS', 'GROUP_LABEL', 'T']);
  const pages = new Map();
  const fs = {
    readdirSync: () => RELATED_CATALOG.map(({ slug }) => ({
      name: slug, isDirectory: () => true,
    })),
    existsSync: (file) => path.relative(ROOT, file) !== missing,
    mkdirSync: () => {},
    writeFileSync(file, html) {
      pages.set(path.relative(ROOT, file), html);
    },
  };
  return {
    APPS, LANGS, pages,
    ...evaluate(GENERATOR, {
      APPS, RELATED_CATALOG, LANGS, GROUP_LABEL, T, fs, console: { log: () => {} },
    }, ['esc', 'relatedCopy']),
  };
}

test('same-language generated recommendations use localized titles and descriptions', () => {
  const { APPS, LANGS, pages, esc } = generate();
  const app = APPS.find(({ slug }) => slug === 'change-risk');
  for (const lang of LANGS) {
    const details = pages.get('public/' + lang.prefix + 'patch-window/index.html');
    const href = '/' + lang.prefix + 'change-risk/';
    const card = details.split('<a class="card" href="' + href + '">')[1]?.split('</a>')[0];
    assert.ok(card?.includes('<h3>' + esc(app.name[lang.code]) + '</h3>'), lang.code);
    assert.ok(card.includes('<p>' + esc(app.description[lang.code]) + '</p>'), lang.code);
    if (lang.code !== 'en') {
      const index = pages.get('public/' + lang.prefix + 'apps-network/index.html');
      assert.ok(index.includes('<li><a href="' + href + '">' +
        esc(app.name[lang.code]) + '</a></li>'), lang.code);
    }
  }
});

test('English fallback and other catalog copy stay unchanged', () => {
  const { pages, relatedCopy, LANGS } = generate('public/pt/change-risk/index.html');
  const page = pages.get('public/pt/patch-window/index.html');
  const card = page.split('<a class="card" href="/change-risk/">')[1]?.split('</a>')[0];
  assert.ok(card?.includes('<h3>Change Risk Score</h3>'));
  const external = { slug: 'stack-audit', href: '/pt/stack-audit/', name: 'Stack Audit' };
  assert.equal(relatedCopy(external, LANGS.find(({ code }) => code === 'pt')), external);
});
