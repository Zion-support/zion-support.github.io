'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const { renderToStaticMarkup } = require('react-dom/server');

const filename = process.env.ZION_FEATURED_SOURCE
  || path.resolve(__dirname, '../../src/components/homepage-featured-ai.tsx');
const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename,
  compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

function item(id, status = 'active') {
  return Object.freeze({ id, status, name: `Name ${id}`, description: `Description ${id}`, aiInsight: `Insight ${id}` });
}

// Run the real component's mount effect and re-render with its resulting state.
// Hooks are bounded here so no browser, network, timers or installed app are needed.
function mount(items) {
  let state;
  let effect;
  const exports = {};
  const browser = { location: { href: '' } };
  const context = {
    exports,
    window: browser,
    require(id) {
      if (id === 'react') {
        return {
          useState(initial) {
            if (state === undefined) {
              state = initial;
            }
            return [state, value => { state = value; }];
          },
          useEffect(callback) { effect = callback; },
        };
      }
      if (id === './ai-components') {
        return Object.fromEntries([['AIComponents', Object.freeze(items)]]);
      }
      if (id === 'react/jsx-runtime') {
        return require(id);
      }
      throw new Error(`Unexpected component dependency: ${id}`);
    },
  };
  vm.runInNewContext(code, context, { filename });
  const initial = exports.default();
  effect();
  const rendered = exports.default();
  return { initial, rendered, state, browser };
}

function elements(node, type) {
  if (Array.isArray(node)) {
    return node.flatMap(child => elements(child, type));
  }
  if (!node || typeof node !== 'object') {
    return [];
  }
  return [...(node.type === type ? [node] : []), ...elements(node.props?.children, type)];
}

test('active selector preserves source order and all component fields without mutating the catalogue', () => {
  const first = item('financial-advisor');
  const second = item('future-component');
  const result = mount([item('health-monitor', 'inactive'), first, item('task-optimizer', 'under-development'), second]);
  assert.deepEqual(JSON.parse(JSON.stringify(result.state)), [
    { ...first, icon: '💰' },
    { ...second, icon: '🤖' },
  ]);
});

test('unknown and inherited object-property IDs always receive a string fallback icon', () => {
  const result = mount(['constructor', 'toString', '__proto__', 'unmapped-component', ''].map(id => item(id)));
  for (const component of result.state) {
    assert.equal(component.icon, '🤖', component.id);
  }
  assert.doesNotThrow(() => renderToStaticMarkup(result.rendered));
});

test('cards retain names, descriptions, count and the innovation-report navigation action', () => {
  const result = mount([item('task-optimizer'), item('hidden-component', 'inactive')]);
  assert.match(renderToStaticMarkup(result.initial), /Powered by 0 /);
  const html = renderToStaticMarkup(result.rendered);
  assert.match(html, /Powered by 1 /);
  assert.match(html, /Name task-optimizer/);
  assert.match(html, /Description task-optimizer/);
  assert.match(html, /🎯/);
  assert.doesNotMatch(html, /hidden-component/);
  const buttons = elements(result.rendered, 'button');
  assert.equal(buttons.length, 1);
  buttons[0].props.onClick();
  assert.equal(result.browser.location.href, '/innovation-report.html');
});
