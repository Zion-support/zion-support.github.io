// Run with: node --test __tests__/smart-recommendation-price.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { compileFunction } = require('node:vm');
const react = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../app/components/SmartRecommendationEngine.tsx');
const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename,
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;

function renderRecommendations(services, state = ['technology', 'small', 'cloud', '100']) {
  let stateIndex = 0;
  const loadedModule = { exports: {} };
  function resolveImport(specifier) {
    if (specifier === 'react') {
      return { ...react, useState: () => [state[stateIndex++], () => {}], useMemo: callback => callback() };
    }
    if (specifier === 'next/link') {
      return ({ children, ...props }) => react.createElement('a', props, children);
    }
    if (specifier === '@/data/servicesData') {
      return { allServices: services };
    }
    return require(specifier);
  }
  const execute = compileFunction(output, ['require', 'module', 'exports'], { filename });
  execute(resolveImport, loadedModule, loadedModule.exports);
  return renderToStaticMarkup(react.createElement(loadedModule.exports.default));
}

function service(id, price) {
  return { id, title: `cloud ${id}`, description: 'cloud platform', category: 'it', icon: '', benefits: [], features: [], pricing: { monthly: price } };
}

test('a zero-price service receives the same budget eligibility as another affordable service', () => {
  const html = renderRecommendations([service('free', '$0/mo'), service('paid', '$50/mo')]);
  assert.ok(html.indexOf('/services/free') >= 0);
  assert.ok(html.indexOf('/services/free') < html.indexOf('/services/paid'));
  assert.ok(html.includes('$0/mo'));
});

test('malformed and contact-only prices do not crash recommendation rendering', () => {
  const numericPrice = Number('50');
  for (const price of [undefined, null, { amount: 0 }, numericPrice, 'Contact us', '$50/mo']) {
    assert.doesNotThrow(() => renderRecommendations([service('candidate', price)]));
  }
});

test('the recommendation limit and empty form behavior remain intact', () => {
  const services = Array.from({ length: 8 }, (unused, i) => service(`item-${i}`, '$0/mo'));
  assert.equal((renderRecommendations(services).match(/href="\/services\//g) || []).length, 6);
  assert.ok(!renderRecommendations(services, ['', 'medium', '', '']).includes('/services/'));
});
