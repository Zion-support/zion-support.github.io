'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const CLI = path.join(__dirname, 'ai-experiences-health.cjs');
const TEST_TIMEOUT_MS = 5000;
const HTTP_OK = 200;
const ROUTE_COUNT = 58;

// Exercise the real CLI and its report writer, while replacing every HTTPS call.
// Neither successful requests nor redirects can reach the network in these tests.
const PRELOAD = String.raw`
const { EventEmitter } = require('node:events');
const assert = require('node:assert/strict');
const https = require('https');
https.get = (url, options, callback) => {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Unsupported protocol');
  assert.equal(parsed.hostname, 'example.invalid');
  assert.equal(options.headers['User-Agent'], 'ZionAIHealthCheck/1.0');
  assert.equal(options.timeout, 15000);
  const request = new EventEmitter();
  request.destroy = () => {};
  process.nextTick(() => {
    const fixture = parsed.pathname === '/' ? process.env.ZION_HEALTH_FIXTURE : 'healthy';
    if (fixture === 'request-error') {
      request.emit('error', new Error('Fixture request failure'));
      return;
    }
    if (fixture === 'timeout') {
      request.emit('timeout');
      return;
    }
    const response = new EventEmitter();
    response.resume = () => {};
    response.headers = {};
    response.statusCode = 200;
    if (/^redirect-\d+$/.test(fixture)) {
      response.statusCode = Number(fixture.slice('redirect-'.length));
      response.headers.location = '/healthy-target';
    } else if (fixture === 'malformed-location') {
      response.statusCode = 302;
      response.headers.location = 'http://[';
    } else if (fixture === 'unsupported-protocol') {
      response.statusCode = 302;
      response.headers.location = 'http://example.invalid/target';
    } else if (fixture === 'redirect-loop') {
      response.statusCode = 302;
      response.headers.location = '/';
    } else if (fixture === 'http-failure') {
      response.statusCode = 503;
    }
    callback(response);
    if (fixture === 'response-error') {
      response.emit('error', new Error('Fixture response failure'));
    } else if (fixture === 'aborted-response') {
      response.emit('aborted');
    } else {
      response.emit('data', '<title>Fixture title</title><link rel="canonical" href="https://example.invalid/"><h1>Fixture heading</h1>');
      response.emit('end');
    }
  });
  return request;
};
`;

function runFixture(t, fixture) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-ai-health-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const preload = path.join(root, 'https-fixture.cjs');
  fs.writeFileSync(preload, PRELOAD);
  const result = spawnSync(process.execPath, ['--require', preload, CLI], {
    cwd: root,
    env: { SITE_BASE_URL: 'https://example.invalid', ZION_HEALTH_FIXTURE: fixture },
    encoding: 'utf8',
    timeout: TEST_TIMEOUT_MS,
  });
  assert.equal(result.error, undefined, result.stderr);
  assert.equal(result.signal, null, result.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(root, 'automation/reports/ai-experiences-health-latest.json'), 'utf8'));
  const log = fs.readFileSync(path.join(root, 'automation/logs/ai-experiences-health.log'), 'utf8');
  assert.equal(report.summary.total, ROUTE_COUNT);
  assert.equal(report.results.length, ROUTE_COUNT);
  assert.match(log, /Total routes checked: 58/);
  return { result, report };
}

for (const fixture of ['healthy', 'redirect-301', 'redirect-302', 'redirect-307', 'redirect-308']) {
  test(`healthy routes and ${fixture} retain a successful report`, t => {
    const { result, report } = runFixture(t, fixture);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(report.summary.failed, 0);
    assert.equal(report.summary.ok, ROUTE_COUNT);
    assert.equal(report.results[0].status, HTTP_OK);
    assert.equal(report.results[0].title, 'Fixture title');
    assert.equal(report.results[0].canonical, 'https://example.invalid/');
    assert.equal(report.results[0].h1, 'Fixture heading');
    assert.equal(report.results[0].redirect, fixture !== 'healthy');
  });
}

for (const fixture of [
  'malformed-location', 'unsupported-protocol', 'request-error', 'response-error',
  'aborted-response', 'timeout', 'redirect-loop', 'http-failure',
]) {
  test(`${fixture} fails the CLI, keeps both reports and checks remaining routes`, t => {
    const { result, report } = runFixture(t, fixture);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(report.summary.failed, 1);
    assert.equal(report.summary.ok, ROUTE_COUNT - 1);
    assert.equal(report.results[0].ok, false);
    assert.ok(report.results[0].error || report.results[0].status);
    assert.ok(report.results.slice(1).every(item => item.ok));
    assert.doesNotMatch(result.stderr, /UnhandledPromiseRejection|uncaughtException/);
  });
}
