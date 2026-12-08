'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nodeModule = require('node:module');
const test = require('node:test');
const typescript = require('typescript');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://ziontechgroup.com/',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};

const react = require('react');
const { createRoot } = require('react-dom/client');
const sourcePath = path.resolve(__dirname, '../../app/components/AIServiceAdvisor.tsx');
const compiled = typescript.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  fileName: sourcePath,
  compilerOptions: {
    jsx: typescript.JsxEmit.ReactJSX,
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
  reportDiagnostics: true,
});
assert.deepEqual(compiled.diagnostics, []);
const componentModule = new nodeModule(sourcePath, module);
componentModule.paths = nodeModule._nodeModulePaths(path.dirname(sourcePath));
componentModule._compile(compiled.outputText, sourcePath);
const advisor = componentModule.exports.default;

let container;
let root;

test.beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  react.act(() => root.render(react.createElement(advisor)));
});

test.afterEach(() => {
  react.act(() => root.unmount());
  container.remove();
});

test.after(() => dom.window.close());

function openAdvisor() {
  react.act(() => container.querySelector('button').click());
  return container.querySelector('input');
}

function enterText(value) {
  const input = container.querySelector('input');
  const setValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  react.act(() => {
    setValue.call(input, value);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
  return input;
}

function send() {
  const button = [...container.querySelectorAll('button')].find(item => item.textContent === 'Send');
  react.act(() => button.click());
}

function conversation() {
  return container.querySelector('.overflow-y-auto');
}

function pressEnter(options = {}) {
  react.act(() => container.querySelector('input').dispatchEvent(new dom.window.KeyboardEvent('keydown', {
    key: 'Enter', bubbles: true, ...options,
  })));
}

test('opening focuses the accessible business-needs input', () => {
  const input = openAdvisor();
  assert.ok(document.activeElement === input, 'The business-needs input must receive focus');
  assert.equal(input.getAttribute('aria-label'), 'Describe your business needs');
  assert.equal(conversation().getAttribute('role'), 'log');
});

test('service suggestions appear immediately without a pending timeout', () => {
  openAdvisor();
  enterText('  cloud migration  ');
  const originalTimeout = globalThis.setTimeout;
  const scheduled = [];
  globalThis.setTimeout = (callback, delay) => {
    scheduled.push({ callback, delay });
    return 0;
  };
  try {
    send();
    assert.equal(scheduled.length, 0);
    assert.match(conversation().textContent, /Multi-Cloud Architecture/);
    assert.match(conversation().textContent, /Kubernetes Platform Engineering/);
    assert.equal(conversation().children[1].textContent, 'cloud migration');
    assert.equal(container.querySelector('input').value, '');
  } finally {
    globalThis.setTimeout = originalTimeout;
  }
});

test('blank and whitespace-only messages do not add conversation entries', () => {
  openAdvisor();
  const initial = conversation().textContent;
  send();
  enterText('   ');
  send();
  pressEnter();
  assert.equal(conversation().textContent, initial);
});

test('Enter respects composition and Shift, then submits only once', () => {
  openAdvisor();
  enterText('cybersecurity audit');
  const initial = conversation().textContent;
  pressEnter({ isComposing: true });
  assert.equal(conversation().textContent, initial);
  pressEnter({ shiftKey: true });
  assert.equal(conversation().textContent, initial);
  pressEnter();
  assert.match(conversation().textContent, /Enterprise Cybersecurity SOC/);
  const submitted = conversation().textContent;
  pressEnter();
  assert.equal(conversation().textContent, submitted);
});

test('an unknown topic asks for context instead of claiming a match', () => {
  openAdvisor();
  enterText('hello there');
  send();
  assert.match(conversation().textContent, /Please describe the process or technology/);
  assert.doesNotMatch(conversation().textContent, /Multi-Cloud Architecture|Enterprise Cybersecurity SOC/);
});

test('closing and reopening retains the conversation and restores focus', () => {
  openAdvisor();
  enterText('server backup');
  send();
  const previous = conversation().textContent;
  react.act(() => container.querySelector('button[aria-label="Close service advisor"]').click());
  const input = openAdvisor();
  assert.equal(conversation().textContent, previous);
  assert.ok(document.activeElement === input, 'The business-needs input must regain focus');
});

test('user text stays text even when it resembles HTML', () => {
  openAdvisor();
  const text = '<img src=x onerror=alert(1)> cloud';
  enterText(text);
  send();
  assert.equal(conversation().querySelector('img'), null);
  assert.ok(conversation().textContent.includes(text));
});

test('the next steps use free Discovery and the official commercial channels', () => {
  openAdvisor();
  const links = [...container.querySelectorAll('a')];
  assert.deepEqual(links.map(link => link.getAttribute('href')), [
    '/en/discovery/',
    'mailto:commercial@ziontechgroup.com',
    'https://wa.me/5511976140076',
  ]);
  assert.match(links[0].textContent, /free online Discovery/);
  assert.doesNotMatch(container.textContent, /302 464 0950|perfect services|Free consultation/);
});
