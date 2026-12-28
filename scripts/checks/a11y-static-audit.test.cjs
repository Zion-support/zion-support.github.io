'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const sourcePath = process.env.A11Y_AUDIT_SOURCE || path.join(__dirname, 'a11y-static-audit.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');

// Execute the actual CLI with synthetic browser, filesystem, and process objects.
// No browser launches, filesystem writes, network requests, or real exits occur.
function runAudit(options = {}) {
  const primaryError = options.primaryError ?? new Error('audit fixture failure');
  const closeError = new Error('close fixture failure');
  const state = {
    launches: [], visits: [], closeCalls: 0, stdout: '', warnings: [], errors: [],
    files: new Map(), exitCode: 0, primaryError, closeError,
  };
  const failAt = (stage) => {
    if (options.failAt === stage) {
      throw primaryError;
    }
  };
  const page = {
    url() { return options.redirect || state.visits.at(-1)?.url; },
    goto(url, settings) {
      state.visits.push({ url, settings });
      return options.failAt === 'goto' ? Promise.reject(primaryError) : Promise.resolve({ ok: () => options.httpOk !== false });
    },
  };
  const browser = {
    newContext() {
      if (options.failAt === 'newContext') {
        return Promise.reject(primaryError);
      }
      return Promise.resolve({
        newPage() {
          return options.failAt === 'newPage' ? Promise.reject(primaryError) : Promise.resolve(page);
        },
      });
    },
    close() {
      state.closeCalls++;
      return options.closeFails ? Promise.reject(closeError) : Promise.resolve();
    },
  };
  const chromium = {
    launch(settings) {
      state.launches.push(settings);
      if (options.failAt === 'launch' || (options.fallback && state.launches.length === 1)) {
        return Promise.reject(primaryError);
      }
      return Promise.resolve(browser);
    },
  };
  class FixtureAxeBuilder {
    constructor(settings) {
      assert.equal(settings.page, page);
    }
    analyze() {
      return options.failAt === 'analyze'
        ? Promise.reject(primaryError)
        : Promise.resolve({ violations: options.violations || [] });
    }
  }
  const fakeFs = {
    mkdirSync() {
      failAt('mkdir');
    },
    writeFileSync(filename, data) {
      failAt('write');
      state.files.set(filename, data);
    },
    appendFileSync(filename, data) {
      failAt('append');
      state.files.set(filename, (state.files.get(filename) || '') + data);
    },
  };
  const fakeRequire = (id) => {
    if (id === 'fs') {
      return fakeFs;
    }
    if (id === 'playwright') {
      return { chromium };
    }
    assert.equal(id, '@axe-core/playwright');
    failAt('axeImport');
    if (options.axeExport === 'named') {
      // eslint-disable-next-line @typescript-eslint/naming-convention -- AxeBuilder is the third-party module's named export.
      return { AxeBuilder: FixtureAxeBuilder };
    }
    return options.axeExport === 'direct' ? FixtureAxeBuilder : { default: FixtureAxeBuilder };
  };
  const completion = runInNewContext(source, {
    require: fakeRequire,
    URL,
    process: {
      env: {
        A11Y_BASE_URL: 'http://audit.invalid', A11Y_PAGES: '/,/contact/',
        GITHUB_OUTPUT: 'output', GITHUB_STEP_SUMMARY: 'summary', GITHUB_SHA: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', GITHUB_RUN_ID: '123', GITHUB_RUN_ATTEMPT: '1', ...options.env,
      },
      stdout: { write(text) { state.stdout += text; } },
      exit(code) { state.exitCode = code; },
    },
    console: {
      log(...parts) { state.stdout += `${parts.join(' ')}\n`; },
      warn(...parts) { state.warnings.push(parts); },
      error(...parts) { state.errors.push(parts); },
    },
  }, { filename: sourcePath });
  return completion.then(() => state);
}

test('successful CLI preserves JSON, stdout, GitHub output, summary and navigation settings', () =>
  runAudit().then(result => {
    assert.equal(result.exitCode, 0);
    assert.equal(result.closeCalls, 1);
    assert.deepEqual(JSON.parse(result.files.get('a11y-results/axe-report.json')), {
      baseUrl: 'http://audit.invalid', total: 0, pages: 2, violations: [],
    });
    assert.equal(result.files.get('output'), 'total=0\n');
    assert.equal(result.files.get('summary'), [
      '## Accessibility Audit Results', '', '| Page | Violations |', '|------|------------|',
      '| `/` | 0 |', '| `/contact/` | 0 |', '', 'All audited pages passed accessibility checks.', '',
    ].join('\n'));
    assert.equal(result.stdout, 'Audited http://audit.invalid/: 0 violation(s)\nAudited http://audit.invalid/contact/: 0 violation(s)\nTotal: 0 violation(s) across 2 page(s)\n');
    assert.deepEqual(JSON.parse(JSON.stringify(result.visits)), [
      { url: 'http://audit.invalid/', settings: { waitUntil: 'domcontentloaded', timeout: 60000 } },
      { url: 'http://audit.invalid/contact/', settings: { waitUntil: 'domcontentloaded', timeout: 60000 } },
    ]);
  }));

test('violations remain measured results for the existing workflow policy', () =>
  runAudit({ violations: [{ id: 'color-contrast', impact: 'serious', nodes: [{}], help: 'fixture' }] }).then(result => {
    const report = JSON.parse(result.files.get('a11y-results/axe-report.json'));
    assert.equal(result.exitCode, 0);
    assert.equal(report.total, 2);
    assert.equal(report.violations.length, 2);
    assert.equal(report.violations[0].id, 'color-contrast');
    assert.equal(result.files.get('output'), 'total=2\n');
    assert.match(result.files.get('summary'), /2 total violation\(s\)/);
  }));

test('fallback browser retains Chrome settings and closes once', () =>
  runAudit({ fallback: true }).then(result => {
    assert.equal(result.exitCode, 0);
    assert.equal(result.launches.length, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(result.launches[1])), { channel: 'chrome', args: ['--no-sandbox'] });
    assert.equal(result.warnings.length, 1);
    assert.equal(result.closeCalls, 1);
  }));

for (const axeExport of ['named', 'direct']) {
  test(`preserves ${axeExport} AxeBuilder module support`, () =>
    runAudit({ axeExport }).then(result => {
      assert.equal(result.exitCode, 0);
      assert.equal(result.closeCalls, 1);
    }));
}

for (const failAt of ['axeImport', 'launch', 'newContext', 'newPage', 'goto', 'analyze', 'mkdir', 'write', 'append']) {
  test(`${failAt} failure remains nonzero and closes an acquired browser`, () =>
    runAudit({ failAt }).then(result => {
      assert.equal(result.exitCode, 1);
      assert.equal(result.closeCalls, ['axeImport', 'launch'].includes(failAt) ? 0 : 1);
      const error = result.errors.at(-1)[1];
      assert.equal(error.cause ?? error, result.primaryError);
    }));
}

test('close failure after a successful audit fails the CLI with its cause', () =>
  runAudit({ closeFails: true }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.closeCalls, 1);
    const error = result.errors.at(-1)[1];
    assert.equal(error.cause ?? error, result.closeError);
    assert.equal(result.files.get('output'), 'total=0\n');
  }));

test('close failure cannot replace the primary audit failure', () =>
  runAudit({ failAt: 'analyze', closeFails: true }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.closeCalls, 1);
    assert.equal(result.errors[0][1], result.closeError);
    assert.equal(result.errors.at(-1)[1].cause, result.primaryError);
  }));

test('falsy primary rejection is still retained if browser cleanup fails', () =>
  runAudit({ failAt: 'goto', primaryError: false, closeFails: true }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.errors.at(-1)[1].cause, false);
  }));

test('PR72775 unique assertions: default localhost and unknown impact', () => runAudit({env:{A11Y_BASE_URL:undefined},violations:[{id:'image-alt',nodes:[{}],help:'fixture'}]}).then(r => {
  const report=JSON.parse(r.files.get('a11y-results/axe-report.json'));
  assert.equal(report.baseUrl,'http://localhost:3000');
  assert.equal(report.violations[0].impact,'unknown');
  assert.equal(r.exitCode,0);
}));
for(const failAt of ['launch','newContext','newPage','goto','analyze','write']) {
  test('PR72775 unique assertion: no legacy report on '+failAt, () => runAudit({failAt}).then(r => {
    assert.equal(r.files.has('a11y-results/axe-report.json'),false);
    assert.equal(r.exitCode,1);
  }));
}
test('versioned successful result records complete per-route counts and provenance', () => runAudit({violations:[{id:'image-alt',nodes:[{}],help:'fixture'}]}).then(r => {
  const evidence=JSON.parse(r.files.get('a11y-results/axe-outcomes-v1.json'));
  assert.equal(evidence.schemaVersion,1);
  assert.equal(evidence.status,'complete');
  assert.deepEqual(evidence.provenance,{revision:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',runId:'123',runAttempt:'1'});
  assert.deepEqual(evidence.expectedRoutes,['/','/contact/']);
  assert.deepEqual(evidence.outcomes,[{route:'/',status:'complete',violations:1},{route:'/contact/',status:'complete',violations:1}]);
}));
for (const options of [{httpOk:false},{redirect:'http://audit.invalid/other/'},{failAt:'goto'},{failAt:'analyze'}]) {
  test('failed route cannot be recorded as zero or complete: '+JSON.stringify(options),() => runAudit(options).then(r => {
    const evidence=JSON.parse(r.files.get('a11y-results/axe-outcomes-v1.json'));
    assert.equal(r.exitCode,1);
    assert.equal(evidence.status,'error');
    assert.equal(evidence.outcomes[0].status,'error');
    assert.equal(evidence.outcomes[1].status,'not-run');
    assert.equal(Object.hasOwn(evidence.outcomes[0],'violations'),false);
  }));
}
test('cleanup failure cannot yield complete evidence',() => runAudit({closeFails:true}).then(r => {
  const evidence=JSON.parse(r.files.get('a11y-results/axe-outcomes-v1.json'));
  assert.equal(r.exitCode,1);
  assert.equal(evidence.status,'error');
  assert.equal(evidence.failureStage,'cleanup');
}));
