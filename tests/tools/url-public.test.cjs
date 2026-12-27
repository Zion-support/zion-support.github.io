'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const directory = path.join(__dirname, '../../public/tools/url-encoder-decoder');
const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(directory, 'app.js'), 'utf8');

function tool(t) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://ziontechgroup.com/tools/url-encoder-decoder/' });
  t.after(() => dom.window.close());
  const { window } = dom;
  const { document } = window;
  const field = id => document.getElementById(id);
  vm.runInContext(script, dom.getInternalVMContext());
  function choose(type, mode = 'encode') {
    field('url-scope').value = type;
    field('url-scope').dispatchEvent(new window.Event('change', { bubbles: true }));
    const radio = document.querySelector(`input[value="${mode}"]`);
    radio.checked = true;
    radio.dispatchEvent(new window.Event('change', { bubbles: true }));
  }
  function enter(value) {
    field('url-input').value = value;
    field('url-input').dispatchEvent(new window.Event('input', { bubbles: true }));
  }
  function submit() {
    const event = new window.Event('submit', { bubbles: true, cancelable: true });
    field('url-form').dispatchEvent(event);
    assert.equal(event.defaultPrevented, true, 'the form does not navigate or submit data');
    return field('url-output').value;
  }
  return { window, document, field, choose, enter, submit };
}

test('publishes a labelled local tool at its canonical route, without a redirect', t => {
  const { document, field } = tool(t);
  assert.equal(document.querySelector('link[rel="canonical"]').href, 'https://ziontechgroup.com/tools/url-encoder-decoder/');
  assert.equal(document.querySelector('meta[http-equiv="refresh"]'), null);
  assert.equal(document.querySelector('script').getAttribute('src'), '/tools/url-encoder-decoder/app.js');
  assert.equal(field('url-controls').disabled, false);
  assert.equal(field('url-output').readOnly, true);
  assert.equal(field('copy-result').disabled, true);
  for (const id of ['url-scope', 'url-input', 'url-output']) {
    assert.ok(document.querySelector(`label[for="${id}"]`));
  }
  assert.equal(field('tool-error').getAttribute('role'), 'alert');
  assert.equal(field('result-status').getAttribute('role'), 'status');
  assert.ok(document.querySelector('a[href="/apps/"]'));
  assert.ok(document.querySelector('a[href="/discovery/#dq"]'));
  assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML/);
});

test('query example preserves every field and repeated or empty values', t => {
  const ui = tool(t);
  ui.choose('query');
  ui.enter('name=John Doe&email=user@example.com&tag=one&tag=two&&empty=&flag&');
  assert.equal(ui.submit(), 'name=John%20Doe&email=user%40example.com&tag=one&tag=two&&empty=&flag&');
  assert.deepEqual(Array.from(new URLSearchParams(ui.field('url-output').value)), [
    ['name', 'John Doe'], ['email', 'user@example.com'], ['tag', 'one'], ['tag', 'two'], ['empty', ''], ['flag', ''],
  ]);
});

test('query decoding handles plus, escaped separators and repeated keys', t => {
  const ui = tool(t);
  ui.choose('query', 'decode');
  ui.enter('first+name=John+Doe&literal=a%2Bb&tag=one&tag=two&x%3Dy=z%26w');
  assert.equal(ui.submit(), 'first name=John Doe&literal=a+b&tag=one&tag=two&x=y=z&w');
});

test('query conversion round trips Unicode, new lines and extra equals without trimming', t => {
  const ui = tool(t);
  const input = ' city = São Paulo \nemoji=🔧&plus=a+b&percent=50%&equation=a=b&empty=\n';
  ui.choose('query');
  ui.enter(input);
  const encoded = ui.submit();
  assert.match(encoded, /equation=a%3Db/);
  ui.choose('query', 'decode');
  ui.enter(encoded);
  assert.equal(ui.submit(), input);
});

test('component and full URL modes retain their distinct delimiter and plus behavior', t => {
  const ui = tool(t);
  ui.choose('component');
  ui.enter('a+b&c=🔧');
  assert.equal(ui.submit(), 'a%2Bb%26c%3D%F0%9F%94%A7');
  ui.choose('component', 'decode');
  ui.enter('hello+world%2B');
  assert.equal(ui.submit(), 'hello+world+');
  ui.choose('full');
  ui.enter('https://example.com/search?q=São Paulo&x=1#top');
  assert.equal(ui.submit(), 'https://example.com/search?q=S%C3%A3o%20Paulo&x=1#top');
  ui.choose('full', 'decode');
  ui.enter('https://example.com/?x=a%26b%20c');
  assert.equal(ui.submit(), 'https://example.com/?x=a%26b c');
});

test('invalid escapes and Unicode show an accessible error and remove stale output', t => {
  const ui = tool(t);
  for (const value of ['name=%', 'name=%ZZ', 'name=%C3%28']) {
    ui.choose('query');
    ui.enter('good=value');
    ui.submit();
    ui.choose('query', 'decode');
    ui.enter(value);
    assert.equal(ui.submit(), '');
    assert.equal(ui.field('tool-error').hidden, false);
    assert.equal(ui.field('url-input').getAttribute('aria-invalid'), 'true');
    assert.equal(ui.field('copy-result').disabled, true);
    assert.equal(ui.document.activeElement, ui.field('url-input'));
  }
  ui.choose('component');
  ui.enter('\uD800');
  assert.equal(ui.submit(), '');
  assert.match(ui.field('tool-error').textContent, /Unicode/);
});

test('input and option changes invalidate old results; empty input and reset are safe', t => {
  const ui = tool(t);
  ui.enter('hello world');
  ui.submit();
  ui.enter('changed');
  assert.equal(ui.field('url-output').value, '');
  assert.equal(ui.field('copy-result').disabled, true);
  ui.submit();
  ui.choose('query', 'decode');
  assert.equal(ui.field('url-output').value, '');
  assert.equal(ui.field('convert').textContent, 'Decode text');
  ui.field('url-form').reset();
  assert.equal(ui.field('url-input').value, '');
  assert.equal(ui.submit(), '');
  assert.match(ui.field('result-status').textContent, /Paste text/);
  assert.equal(ui.field('copy-result').disabled, true);
});

test('every example converts successfully in both operations', t => {
  const ui = tool(t);
  for (const type of ['component', 'full', 'query']) {
    for (const mode of ['encode', 'decode']) {
      ui.choose(type, mode);
      ui.field('load-example').click();
      assert.ok(ui.submit());
      assert.equal(ui.field('tool-error').hidden, true);
    }
  }
});

test('copy confirms clipboard success and offers manual selection on rejection', async t => {
  try {
    const ui = tool(t);
    const copied = [];
    Object.defineProperty(ui.window.navigator, 'clipboard', { configurable: true, value: {
      writeText: value => { copied.push(value); return Promise.resolve(); },
    } });
    ui.enter('hello world');
    ui.submit();
    ui.field('copy-result').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(copied, ['hello%20world']);
    assert.equal(ui.field('result-status').textContent, 'Result copied.');
    Object.defineProperty(ui.window.navigator, 'clipboard', { value: {
      writeText: () => Promise.reject(new Error('Permission denied')),
    } });
    ui.field('copy-result').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(ui.field('result-status').textContent, /copy it manually/);
    assert.equal(ui.document.activeElement, ui.field('url-output'));
    assert.equal(ui.field('url-output').selectionEnd, 'hello%20world'.length);
  } catch (error) {
    throw new Error('Clipboard behavior regression', { cause: error });
  }
});
