'use strict';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const typescript = require('typescript');
const { JSDOM: DOM } = require('jsdom');
const react = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const dom = new DOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/' });
global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = require('react-dom/client');

const sourcePath = process.env.SMART_SEARCH_SOURCE_PATH || path.join(__dirname, '../../app/components/SmartSearchBar.tsx');
const compiled = typescript.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    jsx: typescript.JsxEmit.ReactJSX,
  },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.length, 0);

const STORAGE_KEY = 'ztg_recent_searches';
const RESULT_COUNT = 14;
const services = [
  { id: 'security', title: 'Security Shield', description: 'Threat protection', category: 'security', pricing: { monthly: '$90' } },
  ...Array.from({ length: RESULT_COUNT }, (unused, index) => ({
    id: `cloud-${index}`, title: `Cloud ${index}`, description: 'Cloud migration', category: 'cloud', pricing: { monthly: '$100' },
  })),
];

function mount({ stored = null, storageBlocked = false, ...props } = {}) {
  let saved = stored;
  const routes = [];
  const errors = [];
  const router = { push: value => routes.push(value) };
  const storage = {
    getItem() {
      if (storageBlocked) { throw new Error('Storage unavailable'); }
      return saved;
    },
    setItem(key, value) {
      assert.equal(key, STORAGE_KEY);
      if (storageBlocked) { throw new Error('Storage unavailable'); }
      saved = value;
    },
  };
  function loadModule(id) {
    if (id === 'next/navigation') { return { useRouter: () => router }; }
    if (id === 'next/link') { return { default: () => null }; }
    if (id === '../data/servicesData') { return { allServices: services }; }
    if (id === '@/data/searchServices') { return { searchServices: services }; }
    return require(id);
  }
  const context = { exports: {}, require: loadModule, document, localStorage: storage };
  Object.assign(context, Object.fromEntries([['URLSearchParams', URLSearchParams]]));
  vm.runInNewContext(compiled.outputText, context, { filename: sourcePath });
  const component = context.exports.default;
  const serverMarkup = renderToStaticMarkup(react.createElement(component, props));
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container, { onUncaughtError: error => errors.push(error) });
  react.act(() => root.render(react.createElement(react.StrictMode, null, react.createElement(component, props))));
  const inputSetter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  function inputNode() { return container.querySelector('input'); }
  return {
    container, routes, errors, serverMarkup,
    saved: () => saved,
    expanded: () => inputNode()?.getAttribute('aria-expanded'),
    results: () => [...container.querySelectorAll('li[role="option"] p:first-child')].map(node => node.textContent),
    recent: () => [...container.querySelectorAll('button')].filter(node => node.textContent.includes('⌨')).map(node => node.textContent.replace('⌨ ', '')),
    focus() { react.act(() => inputNode().focus()); },
    input(value) {
      react.act(() => {
        inputSetter.call(inputNode(), value);
        inputNode().dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
    },
    key(key) { react.act(() => inputNode().dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true }))); },
    click(label) {
      const button = [...container.querySelectorAll('button')].find(node => node.textContent.trim() === label);
      assert.ok(button, `Missing button: ${label}`);
      react.act(() => button.click());
    },
    outside() { react.act(() => document.body.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }))); },
    close() { react.act(() => root.unmount()); container.remove(); },
  };
}

after(() => dom.window.close());

test('an empty field without history does not advertise an absent popup', () => {
  const view = mount();
  try {
    assert.match(view.serverMarkup, /Search services/);
    view.focus();
    assert.equal(view.expanded(), 'false');
    assert.equal(view.container.querySelector('#search-results'), null);
    assert.deepEqual(view.errors, []);
  } finally { view.close(); }
});

test('a query with no matches shows the existing fallback and expanded popup', () => {
  const view = mount();
  try {
    view.input('zzzzzzzzzzzz');
    assert.match(view.container.textContent, /No services match/);
    assert.match(view.container.textContent, /Try different keywords/);
    assert.equal(view.expanded(), 'true');
    assert.deepEqual(view.results(), []);
  } finally { view.close(); }
});

test('Escape and an outside click close the no-match popup', () => {
  const view = mount();
  try {
    view.input('zzzzzzzzzzzz');
    view.key('Escape');
    assert.equal(view.expanded(), 'false');
    assert.equal(view.container.querySelector('#search-results'), null);
    view.input('zzzzzzzzzzz');
    view.outside();
    assert.equal(view.expanded(), 'false');
    assert.equal(view.container.querySelector('#search-results'), null);
  } finally { view.close(); }
});

test('mixed history ignores nonstrings and empty terms without crashing', () => {
  const view = mount({ stored: JSON.stringify([{}, 1, null, '', '   ', 'cloud', 'security']) });
  try {
    assert.deepEqual(view.errors, []);
    view.focus();
    assert.deepEqual(view.recent(), ['cloud', 'security']);
    view.click('⌨ cloud');
    assert.deepEqual(view.routes, ['/services?q=cloud']);
  } finally { view.close(); }
});

test('nonarray and malformed stored histories remain usable', () => {
  for (const stored of ['"cloud"', '{}', 'null', '{broken']) {
    const view = mount({ stored });
    try {
      assert.deepEqual(view.errors, []);
      view.focus();
      assert.deepEqual(view.recent(), []);
      view.input('cloud');
      view.key('Enter');
      assert.deepEqual(view.routes, ['/services?q=cloud']);
      assert.deepEqual(JSON.parse(view.saved()), ['cloud']);
    } finally { view.close(); }
  }
});

test('valid history preserves the six-item cap and submit deduplication', () => {
  const view = mount({ stored: JSON.stringify(['one', 'two', 'three', 'four', 'five', 'six', 'seven']) });
  try {
    view.focus();
    assert.deepEqual(view.recent(), ['one', 'two', 'three', 'four', 'five', 'six']);
    view.input('  two  ');
    view.key('Enter');
    assert.deepEqual(JSON.parse(view.saved()), ['two', 'one', 'three', 'four', 'five', 'six']);
    assert.deepEqual(view.routes, ['/services?q=two']);
    assert.equal(view.expanded(), 'false');
  } finally { view.close(); }
});

test('storage access failures do not prevent search submission', () => {
  const view = mount({ storageBlocked: true });
  try {
    view.input('cloud');
    view.key('Enter');
    assert.deepEqual(view.routes, ['/services?q=cloud']);
    assert.deepEqual(view.errors, []);
  } finally { view.close(); }
});

test('matching order, twelve-result cap and service destinations remain unchanged', () => {
  const view = mount();
  try {
    view.input('Cloud');
    assert.deepEqual(view.results(), Array.from({ length: 12 }, (unused, index) => `Cloud ${index}`));
    assert.match(view.container.textContent, /\$100\/mo/);
    const firstResult = view.container.querySelector('li[role="option"] button');
    react.act(() => firstResult.click());
    assert.deepEqual(view.routes, ['/services/cloud-0']);
  } finally { view.close(); }
});

test('initial category and query still govern search submission', () => {
  const view = mount({ initialQuery: 'Security', initialCategory: 'security' });
  try {
    view.focus();
    assert.deepEqual(view.results(), ['Security Shield']);
    view.key('Enter');
    assert.deepEqual(view.routes, ['/services?q=Security&category=security']);
  } finally { view.close(); }
});
