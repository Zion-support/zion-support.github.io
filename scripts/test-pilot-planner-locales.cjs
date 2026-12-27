'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = process.argv[2] || 'public';
const origin = 'https://ziontechgroup.com';
const fields = ['process', 'baseline', 'owner', 'systems', 'risk', 'metric', 'stop'];
const locales = {
  pt: ['Rascunho do plano de 30 dias', 'Processo ou problema', 'DIAS 26–30 — DECISÃO', 'Copiado'],
  en: ['30-day draft plan', 'Process or problem', 'DAYS 26–30 — DECISION', 'Copied'],
  es: ['Borrador del plan de 30 días', 'Proceso o problema', 'DÍAS 26–30 — DECISIÓN', 'Copiado'],
  fr: ['Brouillon du plan de 30 jours', 'Processus ou problème', 'JOURS 26–30 — DÉCISION', 'Copié'],
  de: ['Entwurf eines 30-Tage-Plans', 'Prozess oder Problem', 'TAGE 26–30 — ENTSCHEIDUNG', 'Kopiert'],
};

for (const [locale, [title, firstLabel, decision, copied]] of Object.entries(locales)) {
  test(locale + ': published route and browser-local planner contract', async () => {
    const routeFor = lang => (lang === 'pt' ? '' : '/' + lang) + '/automation-pilot-planner/';
    const route = routeFor(locale);
    const tag = lang => lang === 'pt' ? 'pt-BR' : lang;
    const discovery = '/' + locale + '/discovery/#dq';
    const catalog = locale === 'en' ? '/apps-network/' : '/' + locale + '/apps-network/';
    const docSuffix = locale === 'en' ? '' : '.' + tag(locale).toLowerCase();
    const evidence = '/apps/field-service-evidence-guide' + docSuffix + '.html';
    const html = fs.readFileSync(path.join(root, route.slice(1), 'index.html'), 'utf8');
    assert(html.includes('<html lang="' + tag(locale) + '">'));
    assert(html.includes('rel="canonical" href="' + origin + route + '"'));
    for (const [lang, href] of [
      ...Object.keys(locales).map(lang => [tag(lang), routeFor(lang)]),
      ['x-default', '/en/automation-pilot-planner/'],
    ]) {
      assert(html.includes('rel="alternate" hreflang="' + lang + '" href="' + origin + href + '"'));
    }
    assert.equal((html.match(/rel="alternate"/g) || []).length, 6);
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
    assert(html.includes('href="' + route + '" hreflang="' + tag(locale) + '" lang="' + tag(locale) + '" aria-current="page"'));
    for (const href of [discovery, catalog, evidence]) {
      assert(html.includes('href="' + href + '"'));
    }
    assert.doesNotMatch(html, /<form\b|<script\b[^>]*\bsrc=|<meta\b[^>]*http-equiv="refresh"/i);
    const source = html.match(/<script id="pilot-copy" type="application\/json">([\s\S]*?)<\/script>/i)[1];
    const code = html.match(/<script>([\s\S]+?)<\/script>/i)[1];
    assert.doesNotMatch(code, /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|cookie)\b/);
    const copy = JSON.parse(source);
    assert.equal(copy.lang, locale);
    assert.equal(copy.labels[0], firstLabel);
    assert.equal(copy.labels.length, fields.length);
    assert.equal(copy.stages.length, 10);
    assert.equal(copy.stages[8], decision);
    assert.equal(copy.discoveryURL, origin + discovery);
    assert.equal(copy.guideURL, origin + evidence);

    const ids = [...fields, 'build', 'copy', 'download', 'result', 'plan', 'status', 'pilot-copy'];
    const nodes = Object.fromEntries(ids.map(id => [id, {value: '', textContent: '', hidden: true}]));
    assert(fields.every(id => html.includes('for="' + id + '"') && html.includes('id="' + id + '"')));
    for (const id of ['build', 'copy', 'download']) {
      assert(html.includes('id="' + id + '" type="button"'));
    }
    nodes['pilot-copy'].textContent = source;
    let file, revoked, appliedSelection, scrollBehavior, dataCopied, anchor;
    nodes.result.scrollIntoView = options => { scrollBehavior = options.behavior; };
    const noNetwork = () => assert.fail('The planner must not contact a server or access persistent storage.');
    const navigator = {sendBeacon: noNetwork};
    const context = {
      document: {
        getElementById: id => nodes[id],
        createElement(tag) {
          assert.equal(tag, 'a');
          anchor = {click() { assert.equal(this.href, 'blob:local-plan'); }};
          return anchor;
        },
        createRange: () => ({selectNodeContents(node) { appliedSelection = node; }}),
      },
      navigator,
      fetch: noNetwork,
      localStorage: {setItem: noNetwork},
      sessionStorage: {setItem: noNetwork},
      window: {getSelection: () => ({removeAllRanges() {}, addRange() {}})},
      matchMedia: () => ({matches: true}),
      URL: {
        createObjectURL(blob) { file = blob; return 'blob:local-plan'; },
        revokeObjectURL(url) { revoked = url; },
      },
      setTimeout(fn) { fn(); },
    };
    context.XMLHttpRequest = noNetwork;
    context.WebSocket = noNetwork;
    context.EventSource = noNetwork;
    context.Blob = Blob;
    vm.runInNewContext(code, context, {timeout: 1000});
    try {
      await nodes.copy.onclick();
      nodes.download.onclick();
      assert.equal(nodes.status.textContent, copy.empty);
      assert.equal(file, undefined);
      nodes.build.onclick();
      assert.equal(nodes.result.hidden, false);
      assert.equal(scrollBehavior, 'auto');
      assert(nodes.plan.textContent.startsWith(title + '\n'));
      assert(nodes.plan.textContent.includes(firstLabel + ': ' + copy.defaults[0]));
      for (const stage of copy.stages) {
        assert(nodes.plan.textContent.includes(stage));
      }

      const typed = ['<b>Sample process</b>', '2 days', 'QA reviewer', 'Inbox', 'Low', '12 items', 'Pause if unknown'];
      fields.forEach((id, index) => { nodes[id].value = typed[index]; });
      nodes.build.onclick();
      const generated = nodes.plan.textContent;
      typed.forEach((value, index) => assert(generated.includes(copy.labels[index] + ': ' + value)));
      assert.equal(nodes.plan.innerHTML, undefined);
      await nodes.copy.onclick();
      assert.equal(nodes.status.textContent, copy.failed);
      assert.equal(appliedSelection, nodes.plan);
      navigator.clipboard = {writeText() { return Promise.reject(Error('permission denied')); }};
      await nodes.copy.onclick();
      assert.equal(nodes.status.textContent, copy.failed);
      navigator.clipboard = {
        writeText(value) {
          dataCopied = value;
          return Promise.resolve();
        },
      };
      await nodes.copy.onclick();
      assert.equal(dataCopied, generated);
      assert.equal(nodes.status.textContent, copied);
      nodes.download.onclick();
      assert.equal(anchor.download, 'zion-automation-pilot-plan-' + locale + '.txt');
      assert.equal(await file.text(), generated);
      assert.equal(file.type, 'text/plain;charset=utf-8');
      assert.equal(revoked, 'blob:local-plan');
      assert.deepEqual(fields.map(id => nodes[id].value), typed);
    } catch (error) {
      throw new Error('Browser-local planner assertions failed for ' + locale, {cause: error});
    }
  });
}
