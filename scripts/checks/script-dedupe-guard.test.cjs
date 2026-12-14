'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const source = process.env.SCRIPT_REFERENCE_GUARD_SOURCE || path.join(__dirname, 'script-dedupe-guard.cjs');
const EXIT_UNRESOLVED = 2;
const EXIT_INVALID_INPUT = 1;
const CHILD_TIMEOUT_MS = 5000;

function fixture(packageValue, files, check, setup = () => {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-script-guard-'));
  try {
    const manifest = typeof packageValue === 'string' ? packageValue : JSON.stringify(packageValue, null, 2);
    const manifestPath = path.join(directory, 'package.json');
    fs.writeFileSync(manifestPath, manifest);
    for (const file of files) {
      const destination = path.join(directory, file);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, 'throw new Error("The reference audit must never execute this file");\n');
    }
    setup(directory);
    const result = spawnSync(process.execPath, [source], {
      cwd: directory,
      encoding: 'utf8',
      timeout: CHILD_TIMEOUT_MS,
    });
    assert.equal(result.error, undefined);
    assert.equal(fs.readFileSync(manifestPath, 'utf8'), manifest, 'package.json must remain byte-identical');
    const report = result.stdout.trim() ? JSON.parse(result.stdout) : null;
    if (report) {
      assert.equal(report.repaired, 0);
      assert.deepEqual(report.changes, []);
    }
    check(result, report, directory);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test('direct Node path with arguments exists without being executed', () => {
  fixture({ scripts: { audit: 'node scripts/check.cjs --output report.json' } }, ['scripts/check.cjs'], (result, report) => {
    assert.equal(result.status, 0);
    assert.equal(report.checkedReferences, 1);
    assert.deepEqual(report.remaining, []);
    assert.deepEqual(report.unverified, []);
  });
});

test('Bash references use the repository-relative path once', () => {
  fixture({ scripts: { audit: 'bash scripts/check.sh --flag' } }, ['scripts/check.sh'], (result, report) => {
    assert.equal(result.status, 0);
    assert.equal(report.checkedReferences, 1);
  });
});

for (const command of ['node "scripts/check space.cjs" --flag', "node -- 'scripts/check space.cjs'", "bash 'scripts/check space.cjs' --flag"]) {
  test(`literal quoted file path: ${command}`, () => {
    fixture({ scripts: { audit: command } }, ['scripts/check space.cjs'], (result, report) => {
      assert.equal(result.status, 0);
      assert.equal(report.checkedReferences, 1);
    });
  });
}

test('a missing command stays missing instead of being changed to echo ok', () => {
  fixture({ scripts: { missing: 'node scripts/missing.cjs' } }, [], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.equal(report.mismatchesFound, 1);
    assert.deepEqual(report.remaining, [{ script: 'missing', reason: 'node script not found', target: 'scripts/missing.cjs' }]);
  });
});

test('multiple scripts preserve commas and report each missing target', () => {
  fixture({ scripts: { first: 'bash scripts/missing.sh', second: 'node scripts/missing.cjs', last: 'node scripts/check.cjs' } }, ['scripts/check.cjs'], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.deepEqual(report.remaining.map(item => item.script), ['first', 'second']);
  });
});

test('minified JSON still checks every reference', () => {
  fixture('{"name":"fixture","scripts":{"audit":"node scripts/missing.cjs"}}', [], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.equal(report.mismatchesFound, 1);
  });
});

test('a directory does not count as an executable script file', () => {
  fixture({ scripts: { audit: 'node scripts/dir' } }, ['scripts/dir/file.cjs'], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.match(report.remaining[0].reason, /not a file/);
  });
});

for (const command of [
  'node scripts/check.cjs && node scripts/missing.cjs',
  'MODE=test node scripts/check.cjs',
  'node --require scripts/setup.cjs scripts/check.cjs',
  'bash -c "node scripts/check.cjs"',
  'node "$TARGET"',
  'node scripts/*.cjs',
  'node scripts/?.cjs',
  'node $(touch guard-sentinel)',
]) {
  test(`unsupported shell form remains unresolved: ${command}`, () => {
    fixture({ scripts: { audit: command } }, ['scripts/check.cjs'], (result, report, directory) => {
      assert.equal(result.status, EXIT_UNRESOLVED);
      assert.equal(report.unverified.length, 1);
      assert.equal(fs.existsSync(path.join(directory, 'guard-sentinel')), false);
    });
  });
}

test('references outside the repository cannot receive a verified result', () => {
  fixture({ scripts: { audit: 'node ../outside.cjs' } }, [], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.match(report.unverified[0].reason, /outside/);
  });
});

test('symlinks outside the repository remain unresolved', () => {
  fixture({ scripts: { audit: 'node scripts/link.cjs' } }, ['scripts/check.cjs'], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.match(report.unverified[0].reason, /outside/);
  }, directory => fs.symlinkSync(source, path.join(directory, 'scripts/link.cjs')));
});

test('symlinks to a file inside the repository are valid references', () => {
  fixture({ scripts: { audit: 'node scripts/link.cjs' } }, ['scripts/check.cjs'], (result, report) => {
    assert.equal(result.status, 0);
    assert.equal(report.checkedReferences, 1);
  }, directory => fs.symlinkSync('check.cjs', path.join(directory, 'scripts/link.cjs')));
});

test('other executables are listed as outside this reference-audit scope', () => {
  fixture({ scripts: { test: 'npm test', build: 'next build', message: 'echo ok' } }, [], (result, report) => {
    assert.equal(result.status, 0);
    assert.equal(report.checkedReferences, 0);
    assert.deepEqual(report.skipped, ['test', 'build', 'message']);
    assert.match(report.scope, /other executables/);
  });
});

test('an absent scripts map has an explicit empty audit', () => {
  fixture({ name: 'fixture' }, [], (result, report) => {
    assert.equal(result.status, 0);
    assert.equal(report.checkedReferences, 0);
  });
});

test('a non-string command is unresolved rather than silently ignored', () => {
  fixture({ scripts: { audit: null } }, [], (result, report) => {
    assert.equal(result.status, EXIT_UNRESOLVED);
    assert.equal(report.unverified.length, 1);
  });
});

for (const value of ['{broken', null, [], { scripts: [] }, { scripts: null }]) {
  test(`invalid manifest fails without modifying input: ${JSON.stringify(value)}`, () => {
    fixture(value, [], (result, report) => {
      assert.equal(result.status, EXIT_INVALID_INPUT);
      assert.equal(report, null);
      assert.match(result.stderr, /could not audit package.json/);
    });
  });
}
