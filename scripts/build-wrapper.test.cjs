const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { format } = require('node:util');
const vm = require('node:vm');

const sourcePath = process.env.BUILD_WRAPPER_SOURCE || path.join(__dirname, 'build-wrapper.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');
const OUTPUT_TAIL_LENGTH = 4000;
const BUILD_TIMEOUT_MS = 3_600_000;
const cwd = '/fixture';
const statePath = path.join(cwd, 'automation/reports/build-state.json');

function execute({ files = ['node_modules'], attempts = [''], failWrite = false, failStat = false } = {}) {
  const calls = [];
  const writes = [];
  const output = [];
  const errors = [];
  const present = new Set(files);
  const stopped = new Error('mocked process.exit');
  let exitCode;
  const modules = new Map([
    ['node:path', path],
    ['node:child_process', {
      execSync(command, options) {
        const outcome = attempts[calls.length];
        calls.push({ command, options });
        if (outcome instanceof Error) {
          throw outcome;
        }
        assert.equal(typeof outcome, 'string', 'Unexpected build attempt');
        return outcome;
      },
    }],
    ['node:fs', {
      existsSync(filename) {
        if (failStat) {
          throw new Error('stat unavailable');
        }
        return present.has(filename);
      },
      mkdirSync(directory, options) {
        assert.equal(directory, path.dirname(statePath));
        assert.equal(options.recursive, true);
      },
      writeFileSync(filename, content) {
        if (failWrite) {
          throw new Error('write unavailable');
        }
        writes.push({ filename, value: JSON.parse(content) });
      },
    }],
  ]);
  const context = {
    require(name) {
      assert.ok(modules.has(name), `Unexpected import: ${name}`);
      return modules.get(name);
    },
    console: {
      log: (...args) => output.push(`${format(...args)}\n`),
      error: (...args) => errors.push(format(...args)),
    },
    process: {
      cwd: () => cwd,
      env: { FIXTURE_VALUE: 'preserved' },
      stdout: { write: (value) => output.push(value) },
      exit(code) {
        exitCode = code;
        throw stopped;
      },
    },
  };
  try {
    vm.runInNewContext(source, context, { filename: sourcePath });
  } catch (error) {
    if (error !== stopped) {
      throw error;
    }
  }
  assert.equal(exitCode, 0, 'Preserve the existing documented fallback exit contract');
  return { calls, writes, output, errors, state: writes.at(-1)?.value };
}

function buildFailure(status, stdout, stderr) {
  return Object.assign(new Error('mock build failed'), { status, stdout, stderr });
}

test('stores the actual successful execSync output and unchanged artifact keys', () => {
  const run = execute({
    files: ['node_modules', 'out', 'out/index.html', 'out/404.html', 'out/services/index.html',
      'out/_next/static/chunks/pages', 'docs/index.html', '.next/build/index.html'],
    attempts: ['Compiled successfully\nExport complete\n'],
  });
  assert.equal(run.state.phase, 'build-ok');
  assert.equal(run.state.buildExitCode, 0);
  assert.equal(run.state.lastLines, 'Compiled successfully\nExport complete\n');
  assert.equal(run.state.nextLog, 'exists');
  assert.deepEqual(run.state.artifacts, {
    'out_exists': true,
    'out_index_html_exists': true,
    'out_404_html_exists': true,
    'out_service_index_exists': true,
    'out_services_data_exists': true,
    'docs_index_html_exists': true,
  });
  assert.equal(run.writes[0].filename, statePath);
  assert.equal(run.calls.length, 1);
  assert.deepEqual(run.output, [
    '[build-wrapper] trying next-node-direct: node "--stack-size=8192" --max-old-space-size=15360 "node_modules/next/dist/bin/next" build --webpack\n',
  ]);
  assert.deepEqual(run.errors, []);
});

test('retains exactly the final 4000 characters of successful output', () => {
  const tail = 'x'.repeat(OUTPUT_TAIL_LENGTH - 1) + '\n';
  const run = execute({ attempts: [`discarded-prefix${tail}`] });
  assert.equal(run.state.lastLines, tail);
  assert.equal(run.state.lastLines.length, OUTPUT_TAIL_LENGTH);
});

test('preserves retry order and command settings after a failed build', () => {
  const run = execute({ attempts: [buildFailure(2, 'first stdout', ' first stderr'), 'second success'] });
  assert.equal(run.calls.length, 2);
  assert.equal(run.calls[1].command, 'npm exec -- next build --webpack');
  for (const call of run.calls) {
    assert.equal(call.options.cwd, cwd);
    assert.equal(call.options.encoding, 'utf8');
    assert.equal(call.options.timeout, BUILD_TIMEOUT_MS);
    assert.deepEqual(Array.from(call.options.stdio), ['ignore', 'pipe', 'pipe']);
    assert.deepEqual({ ...call.options.env }, {
      FIXTURE_VALUE: 'preserved',
      NODE_OPTIONS: '--max-old-space-size=15360',
      NEXT_TURBOPACK_USE_WORKER: '0',
      NEXT_TELEMETRY_DISABLED: '1',
    });
  }
  assert.equal(run.state.phase, 'build-ok');
  assert.equal(run.state.lastLines, 'second success');
  assert.deepEqual(run.errors, ['[build-wrapper] next-node-direct output:\nfirst stdout first stderr']);
});

test('preserves bounded error output, final status and all five fallback attempts', () => {
  const tail = 'e'.repeat(OUTPUT_TAIL_LENGTH - 2) + '\n!';
  const failures = Array.from({ length: 5 }, () => buildFailure(2, 'old prefix', tail));
  const run = execute({ files: ['node_modules', 'docs/index.html'], attempts: failures });
  assert.equal(run.calls.length, 5);
  assert.equal(run.state.phase, 'docs-fallback');
  assert.equal(run.state.buildExitCode, 2);
  assert.equal(run.state.lastLines, tail);
  assert.equal(run.state.artifacts.docs_index_html_exists, true);
  assert.equal(run.state.artifacts.out_exists, false);
  assert.deepEqual(run.calls.map((call) => call.command), [
    'node "--stack-size=8192" --max-old-space-size=15360 "node_modules/next/dist/bin/next" build --webpack',
    'npm exec -- next build --webpack',
    'npx --yes next build --webpack',
    'node "node_modules/next/dist/bin/next" build --webpack',
    'node "node_modules/next/dist/bin/next.js" build --webpack',
  ]);
  assert.equal(run.output.at(-1), '[build-wrapper] build failed after attempts: next-node-direct, npm-exec-next, npx-next, next-bin, next-dist; emitting docs-fallback state.\n');
});

test('does not start a build without node_modules and preserves the missing-input state', () => {
  const run = execute({ files: ['docs/index.html'] });
  assert.equal(run.calls.length, 0);
  assert.equal(run.state.phase, 'docs-fallback');
  assert.equal(run.state.buildExitCode, 0);
  assert.equal(run.state.lastLines, 'missing-node_modules');
  assert.equal(run.state.nextLog, 'missing-node_modules');
  assert.equal(run.state.artifacts.docs_index_html_exists, true);
  assert.deepEqual(run.output, ['[build-wrapper] node_modules missing; emitting docs-fallback state.\n']);
});

test('keeps a missing error status as one without losing captured stderr', () => {
  const run = execute({ attempts: Array.from({ length: 5 }, () => buildFailure(null, '', 'terminated')) });
  assert.equal(run.state.buildExitCode, 1);
  assert.equal(run.state.lastLines, 'terminated');
});

test('preserves failure reporting when the state file cannot be written', () => {
  const run = execute({ failWrite: true });
  assert.equal(run.writes.length, 0);
  assert.deepEqual(run.errors, ['writeState write unavailable']);
});

test('treats unavailable stat results as absent without starting a build', () => {
  const run = execute({ failStat: true });
  assert.equal(run.calls.length, 0);
  assert.equal(run.state.lastLines, 'missing-node_modules');
  assert.ok(Object.values(run.state.artifacts).every((exists) => exists === false));
});
