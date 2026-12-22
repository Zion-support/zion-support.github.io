import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { compare } from '../scripts/eslint-delta.mjs';

const shaLength = 40;
const fingerprintLength = 64;
const shiftedLine = 42;
const base = 'a'.repeat(shaLength);
const head = 'b'.repeat(shaLength);
const toolchain = 'c'.repeat(fingerprintLength);
const diagnostic = (message = 'one', line = 1, severity = 2) => ({ ruleId: 'sample-rule', message, line, severity });
const report = (commit, messages, overrides = {}) => ({
  commit, toolchain, expectedFileCount: 1, exitCode: messages.length ? 1 : 0,
  files: [{ filePath: 'src/example.js', messages }], ...overrides,
});
const delta = (before, after) => compare(before, after, base, head);

test('line shifts do not become new findings', () => {
  const result = delta(report(base, [diagnostic()]), report(head, [diagnostic('one', shiftedLine)]));
  assert.equal(result.added, 0);
  assert.equal(result.removed, 0);
  assert.equal(result.strictHeadClean, false);
});

test('repeated identical findings are counted and fixes do not hide regressions', () => {
  const result = delta(report(base, [diagnostic('old'), diagnostic()]),
    report(head, [diagnostic('new'), diagnostic(), diagnostic()]));
  assert.equal(result.added, 2);
  assert.equal(result.removed, 1);
  assert.equal(JSON.stringify(result).includes('"new"'), false);
});

test('warnings count and a clean head remains distinguishable', () => {
  assert.equal(delta(report(base, []), report(head, [diagnostic('warn', 1, 1)])).strictHeadClean, false);
  assert.equal(delta(report(base, [diagnostic()]), report(head, [])).strictHeadClean, true);
});

test('invalid, partial, fatal or mismatched inputs do not produce a report', () => {
  const cases = [
    report(base, []), report(head, [], { toolchain: 'f'.repeat(fingerprintLength) }),
    report(head, [], { exitCode: 2 }), report(head, [], { expectedFileCount: 2 }),
    report(head, [], { exitCode: 1 }), report(head, [{ ...diagnostic(), fatal: true }]),
    report(head, [], { files: [{ filePath: '../example.js', messages: [] }] }),
  ];
  for (const candidate of cases) {
    assert.throws(() => delta(report(base, []), candidate));
  }
});

test('coverage changes are reported even with no findings', () => {
  const result = delta(report(base, []), report(head, [], {
    files: [{ filePath: 'src/replacement.js', messages: [] }],
  }));
  assert.deepEqual(result.addedFiles, ['src/replacement.js']);
  assert.deepEqual(result.removedFiles, ['src/example.js']);
});
