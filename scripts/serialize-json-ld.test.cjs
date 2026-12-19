const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const react = require('react');
const { renderToStaticMarkup, renderToString } = require('react-dom/server');
const { JSDOM: domClass } = require('jsdom');

const helperPath = path.join(__dirname, '../app/utils/serialize-json-ld.ts');
const helperCode = ts.transpileModule(fs.readFileSync(helperPath, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
}).outputText;
const loaded = { exports: {} };
vm.compileFunction(helperCode, ['exports', 'module'], { filename: helperPath })(loaded.exports, loaded);
const { escapeJsonLd } = loaded.exports;

function markup(serialized, renderer = renderToStaticMarkup) {
  return renderer(react.createElement('script', { type: 'application/ld+json', id: 'schema', nonce: 'fixture' }, escapeJsonLd(serialized)));
}

test('escapes HTML delimiters and line separators without changing parsed JSON', () => {
  const data = { text: '</ScRiPt><script>window.jsonLdProbe=1</script><!--&>\u2028\u2029', unicode: 'João 😀', literalEscape: '\\u003c', nested: ['<', null, true] };
  const serialized = JSON.stringify(data, null, 2);
  const escaped = escapeJsonLd(serialized);
  assert.doesNotMatch(escaped, /[<>&\u2028\u2029]/);
  assert.deepEqual(JSON.parse(escaped), data);
  for (const renderer of [renderToStaticMarkup, renderToString]) {
    const dom = new domClass(markup(serialized, renderer), { runScripts: 'dangerously' });
    assert.equal(dom.window.document.querySelectorAll('script').length, 1);
    const script = dom.window.document.querySelector('#schema');
    assert.equal(script.getAttribute('type'), 'application/ld+json');
    assert.equal(script.getAttribute('nonce'), 'fixture');
    assert.deepEqual(JSON.parse(script.textContent), data);
    assert.equal(dom.window.jsonLdProbe, undefined);
    dom.window.close();
  }
});

test('HTML parser control detects the original unescaped script-closing attack', () => {
  const serialized = JSON.stringify({ text: '</script><script>window.jsonLdProbe=1</script>' });
  const dom = new domClass('<script type="application/ld+json">' + serialized + '</script>', { runScripts: 'dangerously' });
  assert.equal(dom.window.jsonLdProbe, 1);
  dom.window.close();
});

test('preserves undefined, null, replacer, indentation and one toJSON evaluation', () => {
  for (const value of [undefined, Symbol('fixture'), () => {}]) {
    assert.equal(escapeJsonLd(JSON.stringify(value)), undefined);
    assert.equal(markup(JSON.stringify(value)), '<script type="application/ld+json" id="schema" nonce="fixture"></script>');
  }
  assert.equal(escapeJsonLd(JSON.stringify(null)), 'null');
  let calls = 0;
  const value = { toJSON() { calls += 1; return { keep: '<value>', drop: 'omitted' }; } };
  const serialized = JSON.stringify(value, ['keep'], '\t');
  assert.equal(calls, 1);
  const escaped = escapeJsonLd(serialized);
  assert.equal(calls, 1);
  assert.ok(escaped.includes('\n\t'));
  assert.deepEqual(JSON.parse(escaped), { keep: '<value>' });
});

test('leaves serialization failures observable', () => {
  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(() => escapeJsonLd(JSON.stringify(cyclic)), TypeError);
  assert.throws(() => escapeJsonLd(JSON.stringify(BigInt(1))), TypeError);
});
