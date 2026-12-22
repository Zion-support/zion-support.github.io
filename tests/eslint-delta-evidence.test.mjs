import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { compareTrustedReports } from '../scripts/eslint-delta-evidence.mjs';

const root = '/checkout/';
const baseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);
const mergeSha = 'c'.repeat(40);
const toolchain = 'd'.repeat(64);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const lint = (message, line = 1) => ({ ruleId: 'rule', severity: 2, message, line });
const raw = (messages, overrides = {}) => Buffer.from(JSON.stringify([{
  filePath: root + 'fixed.js', messages, errorCount: messages.length,
  warningCount: 0, fatalErrorCount: 0, ...overrides,
}]));
const evidence = (base, head) => ({
  version: 1, repository: 'owner/repo', workflowId: '10',
  base: { event: 'push', runId: '100', attempt: 1, artifactId: '11', headSha: baseSha, checkoutSha: baseSha,
    checkoutParents: [], reportSha256: digest(base), checkoutRoot: root, toolchainSha256: toolchain,
    expectedFileCount: 1, exitCode: 1 },
  head: { event: 'pull_request', runId: '200', attempt: 1, artifactId: '12', headSha, checkoutSha: mergeSha,
    checkoutParents: [baseSha, headSha], reportSha256: digest(head), checkoutRoot: root, toolchainSha256: toolchain,
    expectedFileCount: 1, exitCode: 1 },
});

test('verified exact base, repeated diagnostics, and line shifts', () => {
  const base = raw([lint('private'), lint('private')]);
  const head = raw([lint('private', 99), lint('private', 200)]);
  const r = compareTrustedReports(evidence(base, head), base, head);
  assert.equal(r.comparisonAvailable, true);
  assert.equal(r.strictHeadClean, false);
  assert.deepEqual([r.added, r.removed, r.baseDiagnostics], [0, 0, 2]);
  assert.ok(!JSON.stringify(r).includes('private') && !JSON.stringify(r).includes('fixed.js'));
});

test('same-count replacement is not a clean delta', () => {
  const base = raw([lint('private-before'), lint('repeat')]);
  const head = raw([lint('private-after'), lint('repeat', 2)]);
  const r = compareTrustedReports(evidence(base, head), base, head);
  assert.deepEqual([r.baseDiagnostics, r.headDiagnostics, r.added, r.removed], [2, 2, 1, 1]);
});

test('base unavailable, wrong checkout parent, duplicate IDs, incompatible toolchain and tamper are unknown', () => {
  const a = raw([lint('private')]);
  const b = raw([lint('private shifted')]);
  const m = evidence(a, b);
  const overrides = [
    { checkoutParents: ['0'.repeat(40), headSha] },
    { toolchainSha256: 'e'.repeat(64) },
    { artifactId: m.base.artifactId },
    { attempt: 0 },
    { expectedFileCount: 2 },
  ];
  for (const head of overrides) {
    assert.throws(() => compareTrustedReports({ ...m, head: { ...m.head, ...head } }, a, b));
  }
  assert.throws(() => compareTrustedReports(m, undefined, b));
  assert.throws(() => compareTrustedReports(m, b, b), /digest mismatch/);
});

test('report schema, strict status, path and aggregate count are checked', () => {
  const a = raw([lint('private')]);
  const malformed = [
    raw([lint('x')], { filePath: '/otherwise/private.js' }),
    raw([lint('x')], { filePath: root + '../private.js' }),
    raw([lint('x')], { fatalErrorCount: 1 }),
    raw([lint('x')], { errorCount: 9 }),
    raw([{ ...lint('x'), severity: 7 }]),
    Buffer.from('{'),
  ];
  for (const b of malformed) {
    assert.throws(() => compareTrustedReports(evidence(a, b), a, b));
  }
  const m = evidence(a, a);
  assert.throws(() => compareTrustedReports({ ...m, head: { ...m.head, exitCode: 0 } }, a, a));
});

test('one added error is reported even when total strict status was already red', () => {
  const before = raw([lint('existing finding')]);
  const after = raw([lint('existing finding', 41), lint('new finding in the same file', 42)]);
  const r = compareTrustedReports(evidence(before, after), before, after);
  assert.equal(r.comparisonAvailable, true);
  assert.equal(r.strictHeadClean, false);
  assert.deepEqual([r.baseDiagnostics, r.headDiagnostics, r.added, r.removed], [1, 2, 1, 0]);
  assert.equal(r.addedFiles, 0);
});
