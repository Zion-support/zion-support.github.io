'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const typescript = require('typescript');
const react = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ES_MODULE_KEY = '__esModule';

const componentPath = path.resolve(__dirname, '../../app/components/SmartRecommendationEngine.tsx');
const compiled = typescript.transpileModule(fs.readFileSync(componentPath, 'utf8'), {
  fileName: componentPath,
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2020,
    jsx: typescript.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.length, 0);

function loadComponent(services, state) {
  let nextState = 0;
  const componentModule = { exports: {} };
  function requireFixture(id) {
    if (id === 'react') {
      return { ...react, useState: () => [state[nextState++], () => {}], useMemo: fn => fn() };
    }
    if (id === 'next/link') {
      return { [ES_MODULE_KEY]: true, default: ({ children, ...props }) => react.createElement('a', props, children) };
    }
    if (id === '@/data/servicesData') {
      return { allServices: services };
    }
    return require(id);
  }
  vm.runInNewContext(compiled.outputText, {
    require: requireFixture, module: componentModule, exports: componentModule.exports,
  });
  return componentModule.exports;
}

function service(id, price = '$0/mo', category = 'ai') {
  return { id, title: id, description: '', category, icon: '', benefits: [], features: [], pricing: { monthly: price } };
}

function render(services, state) {
  const component = loadComponent(services, state);
  return renderToStaticMarkup(react.createElement(component.default));
}

function serviceLinks(html) {
  return [...html.matchAll(/href="(\/services\/[^"]+)"/g)].map(match => match[1]);
}

test('blank or whitespace-only search does not recommend every service', () => {
  for (const query of ['', ' ', '   ', '\t\n']) {
    assert.deepEqual(serviceLinks(render([service('unrelated')], ['', 'small', query, ''])), []);
  }
});

test('industry-only search does not score unrelated categories through an empty keyword', () => {
  const html = render([service('unrelated')], ['technology', 'small', '', '']);
  assert.deepEqual(serviceLinks(html), []);
});

test('outer and repeated whitespace do not change recommendations', () => {
  const services = [service('cloud-backup', '$0/mo', 'it'), service('unrelated')];
  const normal = serviceLinks(render(services, ['', 'small', 'cloud backup', '']));
  for (const query of [' cloud backup ', 'cloud  backup', '\tcloud\nbackup\t']) {
    assert.deepEqual(serviceLinks(render(services, ['', 'small', query, ''])), normal);
  }
  assert.deepEqual(normal, ['/services/cloud-backup']);
});

test('Discovery action is a navigable free questionnaire link', () => {
  const html = render([], ['', 'medium', '', '']);
  assert.match(html, /<a href="\/discovery\/"[^>]*>Start the free Discovery<\/a>/);
  assert.doesNotMatch(html, /<button[^>]*>Find Solutions<\/button>/);
});

test('zero price remains eligible without losing its display label', () => {
  const html = render([service('cloud-free', '$0/mo', 'it'), service('cloud-paid', '$50/mo', 'it')], ['technology', 'small', 'cloud', '1']);
  assert.deepEqual(serviceLinks(html), ['/services/cloud-free', '/services/cloud-paid']);
  assert.match(html, /\$0\/mo/);
});

test('untrusted non-string catalog prices are not passed to string parsing or React children', () => {
  for (const price of [undefined, null, { amount: 0 }, 100, 'Contact us', '$50/mo']) {
    assert.doesNotThrow(() => render([service('cloud-candidate', price, 'it')], ['technology', 'small', 'cloud', '100']));
  }
});

test('recommendation ranking keeps the existing six-result cap', () => {
  const services = Array.from({ length: 8 }, (value, index) => service(`cloud-${index}`, '$0/mo', 'it'));
  const links = serviceLinks(render(services, ['technology', 'small', 'cloud', '']));
  assert.equal(links.length, 6);
  assert.deepEqual(links, services.slice(0, 6).map(item => `/services/${item.id}`));
});

test('public component name and industry catalog keys remain available', () => {
  const component = loadComponent([], ['', 'medium', '', '']);
  assert.equal(component.default.displayName, 'SmartRecommendationEngine');
  assert.deepEqual(Object.keys(component.INDUSTRY_SERVICES), [
    'financial-services', 'healthcare', 'retail', 'manufacturing', 'logistics', 'technology', 'energy',
  ]);
});
