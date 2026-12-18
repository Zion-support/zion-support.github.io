'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const directory = path.join(__dirname, '../../public/tools/json-formatter');
const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(directory, 'app.js'), 'utf8');

function tool(t, language) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://ziontechgroup.com/tools/json-formatter/' });
  t.after(() => dom.window.close());
  const { window } = dom;
  const { document } = window;
  if (language) {
    document.documentElement.lang = language;
  }
  const field = id => document.getElementById(id);
  vm.runInContext(script, dom.getInternalVMContext());
  function enter(value) {
    field('json-input').value = value;
    field('json-input').dispatchEvent(new window.Event('input', { bubbles: true }));
  }
  function submit(minify = false) {
    if (minify) {
      field('minify').click();
    } else {
      const event = new window.Event('submit', { bubbles: true, cancelable: true });
      field('json-form').dispatchEvent(event);
      assert.equal(event.defaultPrevented, true, 'JSON is never submitted to a server');
    }
    return field('json-output').value;
  }
  return { window, document, field, enter, submit };
}

test('starts with an accessible empty result and a local canonical tool', t => {
  const ui = tool(t);
  assert.equal(ui.field('json-result').hidden, true);
  assert.equal(ui.field('copy-result').disabled, true);
  assert.equal(ui.field('json-controls').disabled, false);
  assert.equal(ui.field('json-output').readOnly, true);
  for (const id of ['json-input', 'json-output']) {
    assert.equal(ui.field(id).labels.length, 1);
  }
  assert.equal(ui.field('tool-error').getAttribute('role'), 'alert');
  assert.equal(ui.field('result-status').getAttribute('role'), 'status');
  assert.equal(ui.document.querySelector('link[rel="canonical"]').href, 'https://ziontechgroup.com/tools/json-formatter/');
  assert.equal(ui.document.querySelector('meta[http-equiv="refresh"]'), null);
  assert.ok(ui.document.querySelector('a[href="/tools/url-encoder-decoder/"]'));
  assert.ok(ui.document.querySelector('a[href="/discovery/#dq"]'));
  assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML/);
});

test('preserves number spelling, repeated keys, order and escaped strings', t => {
  const ui = tool(t);
  const input = String.raw`{ "quantity" : 9007199254740993, "code":1, "code":2, "exponent":1e400, "zero":-0, "scale":1.00, "text":"São Paulo  \u0041 \"OK\"" }`;
  const compact = String.raw`{"quantity":9007199254740993,"code":1,"code":2,"exponent":1e400,"zero":-0,"scale":1.00,"text":"São Paulo  \u0041 \"OK\""}`;
  ui.enter(input);
  assert.equal(ui.submit(true), compact);
  ui.enter(compact);
  const formatted = ui.submit();
  assert.match(formatted, /9007199254740993/);
  assert.match(formatted, /"code": 1,\n  "code": 2/);
  ui.enter(formatted);
  assert.equal(ui.submit(true), compact);
});

test('formats nested empty structures and supports every JSON root type', t => {
  const ui = tool(t);
  ui.enter('{"items":[{},[],{"x":true}],"empty":null}');
  assert.equal(ui.submit(), '{\n  "items": [\n    {},\n    [],\n    {\n      "x": true\n    }\n  ],\n  "empty": null\n}');
  for (const value of ['null', 'false', '0', '"a  b"', '[]', '{}']) {
    ui.enter(value);
    assert.equal(ui.submit(), value);
  }
});

test('invalid or blank JSON clears stale output and reports an input error', t => {
  const ui = tool(t);
  for (const value of [' ', '{"a":}', '{"a":1,}', '{a:1}', 'NaN', '[1 2]', 'true false']) {
    ui.enter('{"valid":true}');
    ui.submit();
    ui.enter(value);
    assert.equal(ui.submit(), '');
    assert.equal(ui.field('json-result').hidden, true);
    assert.equal(ui.field('copy-result').disabled, true);
    assert.equal(ui.field('tool-error').hidden, false);
    assert.equal(ui.field('json-input').getAttribute('aria-invalid'), 'true');
    assert.equal(ui.document.activeElement, ui.field('json-input'));
  }
});

test('edits invalidate output and clearing restores a clean, focused state', t => {
  const ui = tool(t);
  ui.enter('{"before":true}');
  ui.submit();
  ui.enter('{"after":false}');
  assert.equal(ui.field('json-output').value, '');
  assert.equal(ui.field('json-result').hidden, true);
  ui.submit();
  ui.field('json-form').reset();
  assert.equal(ui.field('json-input').value, '');
  assert.equal(ui.field('json-output').value, '');
  assert.equal(ui.field('json-result').hidden, true);
  assert.equal(ui.field('tool-error').hidden, true);
  assert.equal(ui.field('json-input').hasAttribute('aria-invalid'), false);
  assert.equal(ui.document.activeElement, ui.field('json-input'));
});

test('fictional example works and messages match Portuguese or English', t => {
  for (const language of ['pt-BR', 'en']) {
    const ui = tool(t, language);
    ui.field('load-example').click();
    assert.match(ui.field('json-input').value, /DEMO-014/);
    assert.ok(ui.submit());
    assert.match(ui.field('result-status').textContent, language === 'en' ? /original values/ : /valores originais/);
  }
});

test('rejects oversized input without retaining an earlier result', t => {
  const ui = tool(t);
  const maximumBytes = 1024 * 1024;
  ui.enter('"' + 'a'.repeat(maximumBytes) + '"');
  assert.equal(ui.submit(), '');
  assert.match(ui.field('tool-error').textContent, /1 MiB/);
  assert.equal(ui.field('json-result').hidden, true);
});

test('deep indentation is bounded while compact output preserves the same JSON', t => {
  const ui = tool(t, 'en');
  const maximumDepth = 100;
  const deep = '['.repeat(maximumDepth + 1) + '0' + ']'.repeat(maximumDepth + 1);
  ui.enter(deep);
  assert.equal(ui.submit(), '');
  assert.match(ui.field('tool-error').textContent, /100 levels/);
  assert.equal(ui.submit(true), deep);
});

test('clipboard success is confirmed and rejection offers manual copying', async t => {
  try {
    const ui = tool(t, 'en');
    const copied = [];
    Object.defineProperty(ui.window.navigator, 'clipboard', { configurable: true, value: {
      writeText: value => { copied.push(value); return Promise.resolve(); },
    } });
    ui.enter('{"ok":true}');
    const expected = ui.submit();
    ui.field('copy-result').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(copied, [expected]);
    assert.equal(ui.field('result-status').textContent, 'Result copied.');
    Object.defineProperty(ui.window.navigator, 'clipboard', { value: {
      writeText: () => Promise.reject(new Error('Permission denied')),
    } });
    ui.field('copy-result').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(ui.field('result-status').textContent, /Copy it manually/);
    assert.equal(ui.document.activeElement, ui.field('json-output'));
    assert.equal(ui.field('json-output').selectionEnd, expected.length);
  } catch (error) {
    throw new Error('Clipboard regression', { cause: error });
  }
});

test('a late clipboard result cannot describe a subsequently edited input', async t => {
  try {
    const ui = tool(t);
    let finish;
    Object.defineProperty(ui.window.navigator, 'clipboard', { value: {
      writeText: () => new Promise(resolve => { finish = resolve; }),
    } });
    ui.enter('{"before":true}');
    ui.submit();
    ui.field('copy-result').click();
    ui.enter('{"after":true}');
    finish();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(ui.field('result-status').textContent, '');
  } catch (error) {
    throw new Error('Late clipboard regression', { cause: error });
  }
});
