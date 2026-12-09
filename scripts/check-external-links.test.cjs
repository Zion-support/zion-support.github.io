'use strict';

const assert = require('node:assert/strict');
const { EventEmitter: eventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const sourcePath = process.env.LINK_CHECKER_SOURCE || path.join(__dirname, 'check-external-links.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');
const TEST_TIMEOUT_MS = 1000;
const OK_STATUS = 200;
const NOT_FOUND_STATUS = 404;
const REQUEST_TIMEOUT_MS = 8000;

function loadChecker(get, html = '') {
  const output = [];
  const writes = [];
  const fakeFs = {
    existsSync: () => true,
    readdirSync: () => [{ name: 'index.html', isDirectory: () => false }],
    readFileSync: () => html,
    writeFileSync: (file, body) => writes.push({ file, body }),
  };
  const fakeProcess = {
    cwd: () => '/fixture',
    stdout: { write: (message) => output.push(message) },
  };
  const localModule = { exports: {} };
  function loadModule(name) {
    if (name === 'fs') {
      return fakeFs;
    }
    if (name === 'http' || name === 'https') {
      return { get };
    }
    return require(name);
  }
  vm.runInNewContext(source, {
    require: loadModule,
    module: localModule,
    process: fakeProcess,
    console,
  }, { filename: sourcePath });
  return { checker: localModule.exports, output, writes, fakeFs };
}

function responseRequest(event, status = OK_STATUS) {
  const captured = {};
  function get(url, options, onResponse) {
    const req = new eventEmitter();
    req.destroy = () => { captured.destroyed = true; };
    const response = new eventEmitter();
    response.statusCode = status;
    response.resume = () => {
      captured.resumed = true;
      captured.dataListeners = response.listenerCount('data');
      queueMicrotask(() => response.emit(event, event === 'error' ? new Error('stream error') : undefined));
    };
    captured.url = url;
    captured.options = options;
    queueMicrotask(() => onResponse(response));
    return req;
  }
  return { get, captured };
}

test('successful responses are drained without buffering and preserve headers', { timeout: TEST_TIMEOUT_MS }, () => {
  const { get, captured } = responseRequest('end');
  const { checker } = loadChecker(get);
  return checker.request('https://example.test/service').then((result) => {
    assert.equal(result.status, OK_STATUS);
    assert.equal(result.url, 'https://example.test/service');
    assert.equal(captured.resumed, true);
    assert.equal(captured.dataListeners, 0);
    assert.equal(captured.options.headers['user-agent'], 'ZionTechGroup-LinkChecker/1.0 (+https://ziontechgroup.com)');
    assert.equal(captured.options.headers.accept, '*/*');
    assert.equal(captured.options.timeout, REQUEST_TIMEOUT_MS);
  });
});

for (const event of ['aborted', 'error']) {
  test(`response ${event} settles as an unreachable URL`, { timeout: TEST_TIMEOUT_MS }, () => {
    const { get } = responseRequest(event);
    const { checker } = loadChecker(get);
    return checker.request('https://example.test/interrupted').then((result) => {
      assert.equal(result.status, null);
    });
  });
}

test('request timeout destroys the request and settles once', { timeout: TEST_TIMEOUT_MS }, () => {
  let destroyed = false;
  const { checker } = loadChecker(() => {
    const req = new eventEmitter();
    req.destroy = () => {
      destroyed = true;
      req.emit('error', new Error('destroyed'));
    };
    queueMicrotask(() => req.emit('timeout'));
    return req;
  });
  return checker.request('http://example.test/timeout').then((result) => {
    assert.equal(result.status, null);
    assert.equal(destroyed, true);
  });
});

test('request transport failure is recorded as unreachable', { timeout: TEST_TIMEOUT_MS }, () => {
  const { checker } = loadChecker(() => {
    const req = new eventEmitter();
    queueMicrotask(() => req.emit('error', new Error('connection refused')));
    return req;
  });
  return checker.request('https://example.test/unreachable').then((result) => {
    assert.equal(result.status, null);
  });
});

test('scan deduplicates URLs, retains HTTP errors and continues after malformed URLs', { timeout: TEST_TIMEOUT_MS }, () => {
  const html = '<a href="https://example.test/good"></a><img src="https://example.test/good">'
    + '<a href="http://[invalid"></a><a href="https://example.test/missing"></a>'
    + '<a href="#section"></a><a href="/local"></a>';
  const calls = [];
  const { checker, writes } = loadChecker((url, options, onResponse) => {
    calls.push(url);
    if (url === 'http://[invalid') {
      throw new TypeError('Invalid URL');
    }
    const { get } = responseRequest('end', url.endsWith('/missing') ? NOT_FOUND_STATUS : OK_STATUS);
    return get(url, options, onResponse);
  }, html);
  return checker.main().then(() => {
    assert.equal(calls.length, 3);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].file, '/fixture/external-links-report.json');
    const report = JSON.parse(writes[0].body);
    assert.equal(report.totalExternalUrls, 3);
    assert.equal(report.brokenCount, 2);
    assert.deepEqual(report.broken, [
      { url: 'http://[invalid', status: null },
      { url: 'https://example.test/missing', status: NOT_FOUND_STATUS },
    ]);
    assert.equal(typeof report.generatedAt, 'string');
  });
});

test('report write failures still fail the scan', { timeout: TEST_TIMEOUT_MS }, () => {
  const { checker, fakeFs } = loadChecker(() => { throw new Error('unexpected request'); });
  fakeFs.writeFileSync = () => { throw new Error('disk full'); };
  return assert.rejects(checker.main(), /External link scan failed/);
});

test('missing export directory exits without making requests or writing a report', { timeout: TEST_TIMEOUT_MS }, () => {
  const { checker, fakeFs, output, writes } = loadChecker(() => { throw new Error('unexpected request'); });
  fakeFs.existsSync = () => false;
  return checker.main().then(() => {
    assert.equal(writes.length, 0);
    assert.equal(output[0], 'No out/ directory. Exiting.\n');
  });
});
