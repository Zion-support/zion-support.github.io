'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');
const react = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const sourceDirectory = path.resolve(__dirname, '../../tools/color-contrast-checker');
const tolerance = 1e-10;
const maxContrast = 21;
const nearThreshold = 4.49778048462708;

function loadSource(filename, dependencies = require) {
  const compiled = typescript.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      jsx: typescript.JsxEmit.ReactJSX,
    },
  });
  const context = { exports: {}, require: dependencies };
  vm.runInNewContext(compiled.outputText, context, { filename });
  return context.exports;
}

const contrast = loadSource(path.join(sourceDirectory, 'contrast.ts'));

function result(foreground, background) {
  const value = contrast.calculateContrast(foreground, background);
  assert.equal(value.valid, true, value.error);
  assert.ok(Number.isFinite(value.ratio));
  return value;
}

test('black and white have maximum contrast in either order', () => {
  for (const colors of [['#fff', '#000'], ['#000000', '#ffffff']]) {
    const value = result(...colors);
    assert.equal(value.ratio, maxContrast);
    assert.equal(value.normalAA, true);
    assert.equal(value.normalAAA, true);
    assert.equal(value.largeAA, true);
    assert.equal(value.largeAAA, true);
  }
});

test('identical colors have ratio one and fail all text thresholds', () => {
  for (const color of ['#000', '#fff', '#abc', '#73777e']) {
    const value = result(color, color);
    assert.equal(value.ratio, 1);
    assert.equal(value.normalAA, false);
    assert.equal(value.normalAAA, false);
    assert.equal(value.largeAA, false);
    assert.equal(value.largeAAA, false);
  }
});

test('normalizes shorthand, optional hash, whitespace and hexadecimal case', () => {
  const expectedRed = 170;
  const expectedGreen = 187;
  const expectedBlue = 204;
  const expectedRgb = [expectedRed, expectedGreen, expectedBlue];
  for (const text of ['#aBc', ' abc ', '#AABBCC', 'AABBCC']) {
    const color = contrast.parseHexColor(text);
    assert.equal(color.hex, '#aabbcc');
    assert.deepEqual(Array.from(color.rgb), expectedRgb);
    assert.equal(result(text, '#fff').ratio, result('#aabbcc', '#ffffff').ratio);
  }
});

test('rejects partial, non-hex, alpha and CSS values instead of reporting a ratio', () => {
  const invalid = ['', ' ', '#', '#12', '#1234', '#12345', '#1234567', '#12345678',
    '#ggg', '#12zz34', '##fff', 'red', 'rgb(0,0,0)', '#ff fff', 'fff trailing'];
  for (const text of invalid) {
    assert.equal(contrast.parseHexColor(text), null, text);
    for (const colors of [[text, '#fff'], ['#fff', text]]) {
      const value = contrast.calculateContrast(...colors);
      assert.equal(value.valid, false, text);
      assert.equal('ratio' in value, false, text);
      assert.match(value.error, /3- or 6-digit hex/);
    }
  }
});

test('known primary-color contrast values keep distinct AA and AAA classifications', () => {
  const redRatio = 3.9984767707539985;
  const blueRatio = 8.592471358428805;
  const red = result('#f00', '#fff');
  assert.ok(Math.abs(red.ratio - redRatio) < tolerance);
  assert.equal(red.normalAA, false);
  assert.equal(red.normalAAA, false);
  assert.equal(red.largeAA, true);
  assert.equal(red.largeAAA, false);
  const blue = result('#00f', '#fff');
  assert.ok(Math.abs(blue.ratio - blueRatio) < tolerance);
  assert.equal(blue.normalAA, true);
  assert.equal(blue.normalAAA, true);
  assert.equal(blue.largeAA, true);
  assert.equal(blue.largeAAA, true);
});

test('classification uses the unrounded ratio near the AA threshold', () => {
  const value = result('#73777e', '#fff');
  assert.ok(Math.abs(value.ratio - nearThreshold) < tolerance);
  assert.equal(value.ratio.toFixed(2), '4.50');
  assert.equal(value.normalAA, false);
  assert.equal(value.largeAAA, false);
  assert.equal(value.largeAA, true);
});

test('valid colors remain symmetric and bounded across dark and bright pairs', () => {
  const colors = ['#000', '#fff', '#0a0a0a', '#0b0b0b', '#f00', '#0f0', '#00f', '#abcdef'];
  for (const foreground of colors) {
    for (const background of colors) {
      const value = result(foreground, background);
      assert.equal(value.ratio, result(background, foreground).ratio);
      assert.ok(value.ratio >= 1 && value.ratio <= maxContrast);
    }
  }
});

test('the actual component renders its initial white-on-black result and four passes', () => {
  const filename = process.env.CONTRAST_PAGE_SOURCE || path.join(sourceDirectory, 'page.tsx');
  const component = loadSource(filename, name => name === './contrast' ? contrast : require(name)).default;
  const html = renderToStaticMarkup(react.createElement(component));
  assert.match(html, /21\.00.*:1/);
  assert.equal((html.match(/✓ Pass/g) || []).length, 4);
  assert.equal((html.match(/✗ Fail/g) || []).length, 0);
});

