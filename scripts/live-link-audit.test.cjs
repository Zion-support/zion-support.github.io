const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter: eventEmitter } = require('node:events');
const { test } = require('node:test');
const vm = require('node:vm');

const sourcePath = process.env.LIVE_LINK_AUDIT_SOURCE || path.join(__dirname, 'live-link-audit.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');
const fixtureRoot = path.join(__dirname, 'fixture');
const scriptsDir = path.join(fixtureRoot, 'scripts');
const reportPath = path.join(scriptsDir, 'reports', 'live-link-audit.json');
const healthyStatus = 200;
const redirectStatus = 302;
const brokenStatus = 404;
const reportLimit = 200;
const linkCount = 205;

function audit(options = {}) {
  const html = options.html ?? '<a href="/one/">One</a>';
  const requests = [];
  const resumed = [];
  const unhandled = [];
  const errors = [];
  const writes = new Map();
  let destroyed = 0;
  let exitCode = 0;
  let stdout = '';
  const filesystem = {
    readdirSync(directory) {
      return directory === fixtureRoot
        ? [{ name: 'index.html', isDirectory: () => false }]
        : [];
    },
    readFileSync() {
      if (options.readFailure) {
        throw new Error('Fixture file cannot be read');
      }
      return html;
    },
    mkdirSync() {},
    writeFileSync(file, content) {
      if (options.writeFailure) {
        throw new Error('Fixture report cannot be written');
      }
      writes.set(file, content);
    },
  };
  const network = {
    request(target, requestOptions, callback) {
      requests.push({ target, ...requestOptions });
      if (options.behavior === 'request-throw') {
        throw new TypeError('Fixture request cannot be constructed');
      }
      const request = new eventEmitter();
      request.destroy = () => { destroyed++; };
      request.end = () => {
        if (options.behavior === 'end-throw') {
          throw new Error('Fixture request cannot be ended');
        }
        queueMicrotask(() => {
          if (options.behavior === 'request-error') {
            request.emit('error', new Error('Fixture request failed'));
            return;
          }
          if (options.behavior === 'timeout') {
            request.emit('timeout');
            return;
          }
          const response = new eventEmitter();
          response.statusCode = options.status ?? healthyStatus;
          response.resume = () => { resumed.push(target); };
          callback(response);
          queueMicrotask(() => {
            if (options.behavior === 'response-error') {
              if (response.listenerCount('error')) {
                response.emit('error', new Error('Fixture response failed'));
              } else {
                unhandled.push('response-error');
              }
            } else if (options.behavior === 'response-aborted') {
              response.emit('aborted');
            } else {
              response.emit('end');
            }
          });
        });
      };
      return request;
    },
  };
  const builtins = { fs: filesystem, path, https: network, url: require('node:url'), ['node:util']: require('node:util') };
  const completion = vm.runInNewContext(source, {
    ['__dirname']: scriptsDir,
    require(name) {
      assert.ok(Object.hasOwn(builtins, name), `Unexpected module: ${name}`);
      return builtins[name];
    },
    process: {
      env: {},
      stdout: { write(value) { stdout += value; } },
      exit(code) { exitCode = code; },
    },
    console: {
      log(...values) { stdout += `${values.join(' ')}\n`; },
      error(error) { errors.push(error); },
    },
    setTimeout(callback) { queueMicrotask(callback); },
  }, { filename: sourcePath });
  return completion.then(() => ({
    report: writes.has(reportPath) ? JSON.parse(writes.get(reportPath)) : undefined,
    requests, resumed, unhandled, errors, destroyed, exitCode, stdout,
  }));
}

test('drains healthy HEAD responses and writes the existing report shape', () => audit().then(result => {
  assert.equal(result.exitCode, 0);
  assert.equal(result.report.totalFiles, 1);
  assert.equal(result.report.totalChecked, 1);
  assert.equal(result.report.brokenCount, 0);
  assert.deepEqual(result.report.broken, []);
  assert.equal(result.requests[0].method, 'HEAD');
  assert.equal(result.resumed.length, 1);
  assert.equal(result.unhandled.length, 0);
  assert.ok(result.stdout.includes('"totalChecked": 1'));
}));

test('preserves redirect acceptance', () => audit({ status: redirectStatus }).then(result => {
  assert.equal(result.report.brokenCount, 0);
}));

test('preserves HTTP failure reporting without changing diagnostic exit status', () => audit({ status: brokenStatus }).then(result => {
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.report.broken, [{ target: 'https://ziontechgroup.com/one/', status: brokenStatus }]);
  assert.ok(result.stdout.includes('First broken:'));
}));

for (const behavior of ['request-error', 'timeout', 'response-error', 'response-aborted']) {
  test(`keeps the report when a target has ${behavior}`, () => audit({ behavior }).then(result => {
    assert.equal(result.exitCode, 0);
    assert.equal(result.report.totalChecked, 1);
    assert.equal(result.report.brokenCount, 1);
    assert.deepEqual(result.report.broken, [{ target: 'https://ziontechgroup.com/one/', status: 0 }]);
    assert.equal(result.unhandled.length, 0);
    if (behavior === 'timeout') {
      assert.equal(result.destroyed, 1);
    }
  }));
}

for (const behavior of ['request-throw', 'end-throw']) {
  test(`preserves fatal exit, target and cause for ${behavior}`, () => audit({ behavior }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.report, undefined);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0].message, /Could not finish the live link audit/);
    assert.match(result.errors[0].cause.message, /Could not audit https:\/\/ziontechgroup.com\/one\//);
    assert.match(result.errors[0].cause.cause.message, /Fixture request cannot be (constructed|ended)/);
  }));
}

test('deduplicates targets and skips external, template and non-navigation links', () => audit({
  html: '<a href="/one/?a=1">A</a><a href="/one/?a=2">B</a><a href="https://example.org/">C</a><a href="mailto:test@example.org">D</a><a href="#heading">E</a><a href="/base.css">F</a><a href="${SITE}/page">G</a>',
}).then(result => {
  assert.equal(result.report.totalChecked, 1);
  assert.equal(result.requests.length, 1);
}));

test('keeps the broken-link total while capping the report details', () => audit({
  html: Array.from({ length: linkCount }, (value, index) => `<a href="/missing-${index}/">Link</a>`).join(''),
  status: brokenStatus,
}).then(result => {
  assert.equal(result.report.totalChecked, linkCount);
  assert.equal(result.report.brokenCount, linkCount);
  assert.equal(result.report.broken.length, reportLimit);
}));

for (const failure of ['readFailure', 'writeFailure']) {
  test(`preserves failure exit when ${failure} prevents an audit report`, () => audit({ [failure]: true }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.report, undefined);
    assert.equal(result.errors.length, 1);
  }));
}
