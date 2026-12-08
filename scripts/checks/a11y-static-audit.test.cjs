const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'a11y-static-audit.cjs'), 'utf8');

function runAudit(options = {}) {
  const files = new Map();
  const errors = [];
  const warnings = [];
  const visits = [];
  const launches = [];
  const state = { files, errors, warnings, visits, launches, closed: 0, output: '' };
  const mockProcess = {
    env: { A11Y_PAGES: '/,/contact/', GITHUB_OUTPUT: 'output', GITHUB_STEP_SUMMARY: 'summary' },
    exitCode: 0,
    exit(code) { this.exitCode = code; },
    stdout: { write(text) { state.output += text; } },
  };
  const settle = (phase, value) => options.fail === phase
    ? Promise.reject(new Error(`${phase} failed`))
    : Promise.resolve(value);
  const page = {
    goto(url) { visits.push(url); return settle('navigation'); },
  };
  const browser = {
    newContext() { return settle('context', { newPage: () => settle('page', page) }); },
    close() {
      state.closed++;
      return options.closeFailure ? Promise.reject(new Error('close failed')) : Promise.resolve();
    },
  };
  const chromium = {
    launch(config) {
      launches.push(config);
      if (options.fail === 'launch' || (options.fallback && !config.channel)) {
        return Promise.reject(new Error('launch failed'));
      }
      return Promise.resolve(browser);
    },
  };
  function axeBuilder() {
    return { analyze: () => settle('analysis', { violations: options.violations || [] }) };
  }
  const mockFs = {
    mkdirSync() {},
    writeFileSync(file, content) {
      if (options.fail === 'report') { throw new Error('report failed'); }
      files.set(file, content);
    },
    appendFileSync(file, content) { files.set(file, (files.get(file) || '') + content); },
  };
  const modules = new Map([
    ['fs', mockFs],
    ['playwright', { chromium }],
    ['@axe-core/playwright', { default: axeBuilder }],
  ]);
  const result = vm.runInNewContext(source, {
    require(name) {
      assert.ok(modules.has(name), `Unexpected dependency: ${name}`);
      return modules.get(name);
    },
    console: {
      error(...values) { errors.push(values.map(String).join(' ')); },
      warn(...values) { warnings.push(values.map(String).join(' ')); },
    },
    process: mockProcess,
  });
  return Promise.resolve(result).then(() => ({ ...state, exitCode: mockProcess.exitCode }));
}

test('successful audits retain the report, summary and page counts', () => runAudit().then((result) => {
  const report = JSON.parse(result.files.get('a11y-results/axe-report.json'));
  assert.deepEqual(report, { baseUrl: 'http://localhost:3000', total: 0, pages: 2, violations: [] });
  assert.deepEqual(result.visits, ['http://localhost:3000/', 'http://localhost:3000/contact/']);
  assert.equal(result.files.get('output'), 'total=0\n');
  assert.match(result.files.get('summary'), /All audited pages passed accessibility checks/);
  assert.match(result.output, /Total: 0 violation\(s\) across 2 page\(s\)/);
  assert.equal(result.closed, 1);
  assert.equal(result.exitCode, 0);
}));

test('violations remain available to the workflow threshold', () => runAudit({
  violations: [{ id: 'image-alt', nodes: [{}], help: 'Provide an alternative' }],
}).then((result) => {
  const report = JSON.parse(result.files.get('a11y-results/axe-report.json'));
  assert.equal(report.total, 2);
  assert.equal(report.violations[0].impact, 'unknown');
  assert.equal(result.files.get('output'), 'total=2\n');
  assert.match(result.files.get('summary'), /2 total violation/);
  assert.equal(result.exitCode, 0);
}));

test('the system Chrome fallback still audits and closes once', () => runAudit({ fallback: true }).then((result) => {
  assert.equal(result.launches.length, 2);
  assert.equal(result.launches[1].channel, 'chrome');
  assert.equal(result.warnings.length, 1);
  assert.equal(result.closed, 1);
  assert.equal(result.exitCode, 0);
}));

for (const fail of ['launch', 'context', 'page', 'navigation', 'analysis', 'report']) {
  test(`${fail} failure stays nonzero and closes any launched browser`, () => runAudit({ fail }).then((result) => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.closed, fail === 'launch' ? 0 : 1);
    assert.ok(result.errors.some((message) => message.includes(`${fail} failed`)));
    assert.equal(result.files.has('a11y-results/axe-report.json'), false);
  }));
}

test('cleanup failure also makes the audit fail', () => runAudit({ closeFailure: true }).then((result) => {
  assert.equal(result.exitCode, 1);
  assert.equal(result.closed, 1);
  assert.ok(result.errors.some((message) => message.includes('close failed')));
}));

test('cleanup failure does not hide the original audit failure', () => runAudit({
  fail: 'analysis', closeFailure: true,
}).then((result) => {
  assert.equal(result.exitCode, 1);
  assert.equal(result.closed, 1);
  assert.ok(result.errors.some((message) => message.includes('analysis failed')));
  assert.ok(result.errors.some((message) => message.includes('close failed')));
}));
