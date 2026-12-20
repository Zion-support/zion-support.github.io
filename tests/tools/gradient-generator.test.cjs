const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test, after } = require('node:test');
const { JSDOM } = require('jsdom');
const ts = require('typescript');

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/' });
const previousGlobals = new Map();
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  IS_REACT_ACT_ENVIRONMENT: true,
})) {
  previousGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
}
const react = require('react');
const { createRoot } = require('react-dom/client');
const { renderToStaticMarkup } = require('react-dom/server');
const componentPath = process.env.GRADIENT_COMPONENT_PATH ||
  path.resolve(__dirname, '../../tools/gradient-generator/page.tsx');
const source = fs.readFileSync(componentPath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  fileName: componentPath,
}).outputText;
const moduleObject = { exports: {} };
const copied = [];
Object.defineProperty(dom.window.navigator, 'clipboard', {
  value: { writeText: text => { copied.push(text); return Promise.resolve(); } },
});
new vm.Script(compiled, { filename: componentPath }).runInNewContext({
  exports: moduleObject.exports, require, navigator: dom.window.navigator, alert: () => {},
});
const component = moduleObject.exports.default;
const initialCss = 'linear-gradient(to right, #ff0000 0%, #0000ff 100%)';

function withApp(check) {
  const container = dom.window.document.createElement('div');
  dom.window.document.body.append(container);
  const root = createRoot(container);
  try {
    react.act(() => root.render(react.createElement(react.StrictMode, null, react.createElement(component))));
    check(container);
  } finally {
    react.act(() => root.unmount());
    container.remove();
  }
}
function change(element, value) {
  const prototype = element.tagName === 'SELECT'
    ? dom.window.HTMLSelectElement.prototype : dom.window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
  react.act(() => element.dispatchEvent(new dom.window.Event('input', { bubbles: true })));
  react.act(() => element.dispatchEvent(new dom.window.Event('change', { bubbles: true })));
}
function click(element) {
  react.act(() => element.click());
}
function css(container) {
  return container.querySelector('input[readonly]').value;
}
function expectCss(container, value) {
  assert.equal(css(container), `background: ${value};`);
  assert.ok(container.querySelector('[style]').getAttribute('style').includes(value),
    'The preview and copied CSS must represent the same current state');
}
function button(container, text) {
  return [...container.querySelectorAll('button')].find(element => element.textContent.trim() === text);
}

test('renders the initial gradient during server rendering and StrictMode mount', () => {
  assert.ok(renderToStaticMarkup(react.createElement(component)).includes(initialCss));
  withApp(container => expectCss(container, initialCss));
});
test('the first direction edit immediately updates preview and CSS', () => {
  withApp(container => {
    change(container.querySelector('select'), 'to left');
    expectCss(container, 'linear-gradient(to left, #ff0000 0%, #0000ff 100%)');
    change(container.querySelector('select'), '45deg');
    expectCss(container, 'linear-gradient(45deg, #ff0000 0%, #0000ff 100%)');
  });
});
test('switching to radial immediately uses its shape, extent and position', () => {
  withApp(container => {
    click(container.querySelectorAll('input[type="radio"]')[1]);
    expectCss(container, 'radial-gradient(ellipse farthest-corner at center, #ff0000 0%, #0000ff 100%)');
    const selects = container.querySelectorAll('select');
    change(selects[0], 'circle');
    expectCss(container, 'radial-gradient(circle farthest-corner at center, #ff0000 0%, #0000ff 100%)');
    change(selects[1], 'closest-side');
    expectCss(container, 'radial-gradient(circle closest-side at center, #ff0000 0%, #0000ff 100%)');
    change(selects[2], 'top left');
    expectCss(container, 'radial-gradient(circle closest-side at top left, #ff0000 0%, #0000ff 100%)');
  });
});
test('switching back to linear keeps its last selected direction', () => {
  withApp(container => {
    change(container.querySelector('select'), 'to top');
    click(container.querySelectorAll('input[type="radio"]')[1]);
    change(container.querySelector('select'), 'circle');
    click(container.querySelectorAll('input[type="radio"]')[0]);
    expectCss(container, 'linear-gradient(to top, #ff0000 0%, #0000ff 100%)');
  });
});
test('the color picker updates CSS in the same interaction', () => {
  withApp(container => {
    change(container.querySelector('input[type="color"]'), '#00ff00');
    expectCss(container, 'linear-gradient(to right, #00ff00 0%, #0000ff 100%)');
  });
});
test('text color and stop position edits update CSS immediately', () => {
  withApp(container => {
    const inputs = container.querySelectorAll('input[type="text"]:not([readonly])');
    change(inputs[0], '#123456');
    expectCss(container, 'linear-gradient(to right, #123456 0%, #0000ff 100%)');
    change(inputs[1], '25%');
    expectCss(container, 'linear-gradient(to right, #123456 25%, #0000ff 100%)');
  });
});
test('adding a stop includes it without requiring another edit', () => {
  withApp(container => {
    click(button(container, '+ Add Color Stop'));
    expectCss(container, 'linear-gradient(to right, #ff0000 0%, #0000ff 100%, #ffffff 50%)');
  });
});
test('removing an added stop immediately restores the two-stop gradient', () => {
  withApp(container => {
    click(button(container, '+ Add Color Stop'));
    change(container.querySelector('select'), 'to bottom');
    click(container.querySelectorAll('button[title="Remove color stop"]')[2]);
    expectCss(container, 'linear-gradient(to bottom, #ff0000 0%, #0000ff 100%)');
  });
});
test('the existing minimum of two color stops is preserved', () => {
  withApp(container => {
    const removes = container.querySelectorAll('button[title="Remove color stop"]');
    assert.equal(removes.length, 2);
    assert.ok([...removes].every(element => element.disabled));
    click(removes[0]);
    assert.equal(container.querySelectorAll('input[type="color"]').length, 2);
  });
});
test('Copy receives CSS for the current controls after the first edit', () => {
  withApp(container => {
    change(container.querySelector('select'), 'to bottom right');
    click(button(container, 'Copy'));
    assert.equal(copied.at(-1), 'background: linear-gradient(to bottom right, #ff0000 0%, #0000ff 100%);');
  });
});

after(() => {
  dom.window.close();
  for (const [key, descriptor] of previousGlobals) {
    if (descriptor) {
      Object.defineProperty(globalThis, key, descriptor);
    } else {
      delete globalThis[key];
    }
  }
});
