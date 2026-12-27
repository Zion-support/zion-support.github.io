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
const { flushSync } = require('react-dom');
const { createRoot } = require('react-dom/client');

const sourcePath = process.env.NLP_SOURCE_PATH || path.join(__dirname, '../../app/components/NaturalLanguageSearch.tsx');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
    jsx: typescript.JsxEmit.ReactJSX,
  },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.length, 0);

const SEARCH_DELAY = 300;
const HALF_DELAY = SEARCH_DELAY / 2;
const SCORE_PROPERTY = '_score';
const services = [
  { id: 'security', title: 'Security Shield', description: 'Security threat protection', category: 'security' },
  ...Array.from({ length: 8 }, (unused, index) => ({
    id: `cloud-${index}`, title: `Cloud ${index}`, description: 'Cloud migration infrastructure', category: 'cloud',
  })),
  { id: 'cost', title: 'Cost Optimizer', description: 'Save and reduce cost', category: 'optimization' },
];

function createClock() {
  let time = 0;
  let serial = 0;
  const tasks = new Map();
  return {
    schedule(callback, delay) {
      serial += 1;
      tasks.set(serial, { callback, due: time + delay });
      return serial;
    },
    cancel(id) { tasks.delete(id); },
    advance(delta) {
      time += delta;
      for (const [id, task] of [...tasks].sort((left, right) => left[1].due - right[1].due)) {
        if (task.due <= time) {
          tasks.delete(id);
          task.callback();
        }
      }
    },
    pending() { return tasks.size; },
  };
}

function mount() {
  const clock = createClock();
  const context = { exports: {}, require, setTimeout: clock.schedule, clearTimeout: clock.cancel };
  vm.runInNewContext(compiled.outputText, context, { filename: sourcePath });
  const component = context.exports.default;
  const selected = [];
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let mounted = true;
  const props = { services, onSelect: value => selected.push(value) };
  const serverMarkup = renderToStaticMarkup(react.createElement(component, props));
  flushSync(() => root.render(react.createElement(react.StrictMode, null, react.createElement(component, props))));
  const inputSetter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  return {
    container, clock, selected, serverMarkup,
    input(value) {
      flushSync(() => {
        const input = container.querySelector('input');
        inputSetter.call(input, value);
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
    },
    advance(delta) { flushSync(() => clock.advance(delta)); },
    click(index) { flushSync(() => container.querySelectorAll('button')[index].click()); },
    titles() { return [...container.querySelectorAll('button > div:first-child')].map(node => node.textContent); },
    loading() { return Boolean(container.querySelector('.animate-spin')); },
    close() {
      if (mounted) {
        flushSync(() => root.unmount());
        mounted = false;
      }
      container.remove();
    },
  };
}

after(() => dom.window.close());

test('server render and Strict Mode mount start without results or timers', () => {
  const view = mount();
  try {
    assert.match(view.serverMarkup, /What do you need/);
    assert.deepEqual(view.titles(), []);
    assert.equal(view.loading(), false);
    assert.equal(view.clock.pending(), 0);
  } finally { view.close(); }
});

test('keeps delay, six-result limit, order and selected payload', () => {
  const view = mount();
  try {
    view.input('cloud migration');
    assert.equal(view.loading(), true);
    view.advance(SEARCH_DELAY - 1);
    assert.deepEqual(view.titles(), []);
    view.advance(1);
    assert.deepEqual(view.titles(), ['Cloud 0', 'Cloud 1', 'Cloud 2', 'Cloud 3', 'Cloud 4', 'Cloud 5']);
    assert.equal(view.loading(), false);
    view.click(0);
    assert.equal(view.selected.length, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(view.selected[0])), { ...services[1], [SCORE_PROPERTY]: 24 });
  } finally { view.close(); }
});

test('preserves the cost-reduction intent and no-match result', () => {
  const view = mount();
  try {
    view.input('reduce cost');
    view.advance(SEARCH_DELAY);
    assert.deepEqual(view.titles(), ['Cost Optimizer']);
    view.input('unmatchedword');
    view.advance(SEARCH_DELAY);
    assert.deepEqual(view.titles(), []);
    assert.equal(view.loading(), false);
  } finally { view.close(); }
});

test('clearing a pending query clears loading immediately', () => {
  const view = mount();
  try {
    view.input('cloud');
    view.input('');
    assert.equal(view.loading(), false);
    assert.deepEqual(view.titles(), []);
  } finally { view.close(); }
});

test('a cleared query stays empty after the old completion time', () => {
  const view = mount();
  try {
    view.input('cloud');
    view.input('   ');
    view.advance(SEARCH_DELAY);
    assert.deepEqual(view.titles(), []);
    assert.equal(view.loading(), false);
  } finally { view.close(); }
});

test('a newer query remains pending when the obsolete query would finish', () => {
  const view = mount();
  try {
    view.input('cloud');
    view.advance(HALF_DELAY);
    view.input('security');
    view.advance(HALF_DELAY);
    assert.deepEqual(view.titles(), []);
    assert.equal(view.loading(), true);
    view.advance(HALF_DELAY);
    assert.deepEqual(view.titles(), ['Security Shield']);
    assert.equal(view.loading(), false);
  } finally { view.close(); }
});

test('unmount cancels a pending completion', () => {
  const view = mount();
  try {
    view.input('cloud');
    assert.equal(view.clock.pending(), 1);
    view.close();
    assert.equal(view.clock.pending(), 0);
  } finally { view.close(); }
});
