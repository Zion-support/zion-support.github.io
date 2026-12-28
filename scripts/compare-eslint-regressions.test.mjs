import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareReports } from './compare-eslint-regressions.mjs';

const baseRoot = '/base/checkout';
const headRoot = '/head/checkout';
const options = { baseRoot, headRoot };
const original = { msg: 'Original finding', line: 1 };
const modified = { msg: 'Different finding', line: 44 };
const diagnostic = ({ msg, line }) => ({ ruleId: 'curly', severity: 2, message: msg, line });
const file = (root, ...messages) => [{ filePath: root + '/scripts/a.mjs', messages }];
const base = file(baseRoot, diagnostic(original));

test('normalizes checkout roots and ignores line/column-only shifts', () => {
  const compared = compareReports(base, file(headRoot, diagnostic({ ...original, line: 44 })), options);
  assert.equal(compared.added.count, 0);
  assert.equal(compared.removed.count, 0);
  assert.equal(compared.status, 'no-regression');
});

test('detects a replacement at equal total counts', () => {
  const compared = compareReports(base, file(headRoot, diagnostic(modified)), options);
  assert.equal(compared.base.errors, compared.head.errors);
  assert.equal(compared.added.count, 1);
  assert.equal(compared.removed.count, 1);
  assert.equal(compared.status, 'regression');
});

test('preserves duplicate diagnostics within one result', () => {
  const compared = compareReports(base, file(headRoot, diagnostic(original), diagnostic(original)), options);
  assert.equal(compared.added.count, 1);
  assert.equal(compared.added.preview[0].path, 'scripts/a.mjs');
});

test('reports fixed diagnostics without calling them regressions', () => {
  const compared = compareReports(base, file(headRoot), options);
  assert.equal(compared.added.count, 0);
  assert.equal(compared.removed.count, 1);
});

test('detects severity changes', () => {
  const head = file(headRoot, { ...diagnostic(original), severity: 1 });
  assert.equal(compareReports(base, head, options).added.count, 1);
});

test('normalizes Windows separators and drive letter', () => {
  const head = [{ filePath: 'C:\\work\\checkout\\scripts\\a.mjs', messages: [diagnostic(original)] }];
  assert.equal(compareReports(base, head, { baseRoot, headRoot: 'c:/work/checkout/' }).added.count, 0);
});

test('rejects missing, empty, malformed, fatal and out-of-root results', () => {
  const bad = [
    undefined,
    [],
    {},
    [{ filePath: headRoot + '/a.mjs' }],
    file(headRoot, { ...diagnostic(original), fatal: true }),
    file(headRoot, { ...diagnostic(original), ruleId: null }),
    [{ ...file(headRoot)[0], fatalErrorCount: 1 }],
    file('/head/checkout-other', diagnostic(original)),
  ];
  for (const report of bad) {
    assert.throws(() => compareReports(base, report, options));
  }
  assert.throws(() => compareReports(base, [...file(headRoot), ...file(headRoot)], options));
});
