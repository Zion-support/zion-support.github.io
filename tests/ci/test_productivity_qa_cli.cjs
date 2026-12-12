'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../../scripts/test-productivity-qa.cjs'), 'utf8');
const SKIP = 'SKIP artifact staging: supply the pinned catalog Markdown path; navigation and pipeline tests run separately.\n';
function load(cli) {
  const output = [];
  const denied = new Proxy({}, { get() { throw new Error('No staging without catalog'); } });
  const moduleStub = { exports: {} };
  const requireStub = (id) => {
    if (id === 'node:assert/strict') { return assert; }
    if (id === 'node:path') { return path; }
    if (id === 'node:fs' || id === 'node:os' || id.startsWith('./')) { return denied; }
    throw new Error(`Unexpected dependency: ${id}`);
  };
  requireStub.main = cli ? moduleStub : {};
  vm.runInNewContext(source, { module: moduleStub, require: requireStub,
    process: { argv: ['node', 'test-productivity-qa.cjs'], stdout: { write(message) { output.push(message); } } }
  }, { timeout: 1000 });
  return { api: moduleStub.exports, output };
}
test('import is silent and exposes the existing test entry point', () => {
  const loaded = load(false);
  assert.equal(typeof loaded.api.test, 'function');
  assert.deepEqual(loaded.output, []);
});
test('CLI without catalog preserves exact stdout and does not stage', () => {
  assert.equal(load(true).output.join(''), SKIP);
});
test('explicit missing catalog preserves the existing skip behavior', () => {
  for (const catalog of [undefined, null, '']) {
    const loaded = load(false);
    loaded.api.test(catalog);
    assert.equal(loaded.output.join(''), SKIP);
  }
});
