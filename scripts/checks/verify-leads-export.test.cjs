'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'verify-leads-export.cjs');
const REPORT_PATH = 'automation/reports/leads-verification-state.json';
const CLI_TIMEOUT_MS = 10_000;
const REPORT_LIMIT = 50;
const ROUTES_BEYOND_LIMIT = REPORT_LIMIT + 1;

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-leads-verification-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function put(root, name, content = 'synthetic fixture') {
  const filename = path.join(root, name);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, content);
}

function run(root) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd: root,
    encoding: 'utf8',
    timeout: CLI_TIMEOUT_MS,
  });
}

function report(root, result) {
  assert.ifError(result.error);
  assert.equal(result.status, 0);
  return JSON.parse(fs.readFileSync(path.join(root, REPORT_PATH), 'utf8'));
}

test('missing output is reported without manufacturing a build directory', t => {
  const root = fixture(t);
  const state = report(root, run(root));
  assert.equal(fs.existsSync(path.join(root, 'out')), false);
  assert.equal(state.routeIssues.inspected, false);
  assert.equal(state.routeIssues.total, 0);
  assert.match(state.routeIssues.unexported[0], /ENOENT/);
});

test('empty output cannot verify a build or a leads export', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'out'));
  const state = report(root, run(root));
  assert.equal(state.buildStatus, 'not_verified');
  assert.equal(state.leadsExportStatus, 'not_checked');
  assert.equal(state.verificationScope, 'top_level_index_file_presence_only');
  assert.equal(state.routeIssues.inspected, true);
  assert.equal(state.routeIssues.total, 0);
  assert.deepEqual(state.routeIssues.unexported, []);
});

test('an existing route index is only presence evidence, even beside an old build report', t => {
  const root = fixture(t);
  put(root, 'out/demo/index.html', '<!doctype html><title>Synthetic route</title>');
  const oldReport = '{"buildStatus":"ok","missingCount":0}';
  put(root, 'automation/reports/build-and-verify-latest.json', oldReport);
  const state = report(root, run(root));
  assert.equal(state.buildStatus, 'not_verified');
  assert.equal(state.leadsExportStatus, 'not_checked');
  assert.equal(state.routeIssues.inspected, true);
  assert.equal(state.routeIssues.total, 1);
  assert.deepEqual(state.routeIssues.unexported, []);
  assert.equal(fs.readFileSync(path.join(root, 'automation/reports/build-and-verify-latest.json'), 'utf8'), oldReport);
});

test('missing index candidates remain visible without changing the advisory exit', t => {
  const root = fixture(t);
  put(root, 'out/ready/index.html');
  fs.mkdirSync(path.join(root, 'out/missing'));
  const state = report(root, run(root));
  assert.equal(state.routeIssues.total, 2);
  assert.deepEqual(state.routeIssues.unexported, ['missing']);
});

test('a real output read error is marked as an uninspected report', t => {
  const root = fixture(t);
  put(root, 'out', 'a file is not an export directory');
  const state = report(root, run(root));
  assert.equal(state.routeIssues.inspected, false);
  assert.equal(state.routeIssues.total, 0);
  assert.match(state.routeIssues.unexported[0], /ENOTDIR/);
  assert.equal(state.buildStatus, 'not_verified');
  assert.equal(state.leadsExportStatus, 'not_checked');
  assert.equal(fs.readFileSync(path.join(root, 'out'), 'utf8'), 'a file is not an export directory');
});

test('existing candidate exclusions and the fifty-issue report limit are preserved', t => {
  const root = fixture(t);
  for (const name of ['_next', '__next', '_not-found', '_custom']) {
    fs.mkdirSync(path.join(root, 'out', name), { recursive: true });
  }
  for (let index = 0; index < ROUTES_BEYOND_LIMIT; index++) {
    fs.mkdirSync(path.join(root, 'out', `route-${String(index).padStart(2, '0')}`));
  }
  const state = report(root, run(root));
  assert.equal(state.routeIssues.total, ROUTES_BEYOND_LIMIT);
  assert.equal(state.routeIssues.unexported.length, REPORT_LIMIT);
  assert.ok(state.routeIssues.unexported.every(name => name.startsWith('route-')));
});

test('stdout and the original JSON report contain the same timestamped result', t => {
  const root = fixture(t);
  put(root, 'out/demo/index.html');
  const result = run(root);
  const state = report(root, result);
  assert.deepEqual(JSON.parse(result.stdout), state);
  assert.match(state.checkedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(result.stdout, `${JSON.stringify(state, null, 2)}\n`);
});

test('inspection does not modify existing export files', t => {
  const root = fixture(t);
  const html = '<!doctype html><title>Unchanged synthetic fixture</title>';
  const data = '{"synthetic":true}';
  put(root, 'out/demo/index.html', html);
  put(root, 'out/data.json', data);
  const before = fs.readdirSync(path.join(root, 'out'));
  report(root, run(root));
  assert.deepEqual(fs.readdirSync(path.join(root, 'out')), before);
  assert.equal(fs.readFileSync(path.join(root, 'out/demo/index.html'), 'utf8'), html);
  assert.equal(fs.readFileSync(path.join(root, 'out/data.json'), 'utf8'), data);
});

test('a report write failure remains a nonzero CLI failure with no success output', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, REPORT_PATH), { recursive: true });
  const result = run(root);
  assert.ifError(result.error);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /EISDIR/);
  assert.equal(result.stdout, '');
  assert.equal(fs.statSync(path.join(root, REPORT_PATH)).isDirectory(), true);
});
