const assert = require('node:assert/strict');
const events = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const sourcePath = process.env.VERIFY_DEPLOY_SOURCE || path.resolve(__dirname, '../verify-deploy.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');
const httpOk = 200;
const httpForbidden = 403;
const timeoutMs = 30_000;

function exercise(options = {}) {
  const reports = [];
  const probes = [];
  const requests = [];
  const output = [];
  const env = { HOME: '/fixture', USERPROFILE: '/fixture' };
  const fakeProcess = {
    env,
    cwd: () => '/fixture/repo',
    stdout: { write: value => output.push(value) },
    exitCode: 0,
    exit: code => { fakeProcess.exitCode = code; },
  };
  const response = options.response || Object.fromEntries([
    ['status', 'built'], ['build_type', 'workflow'],
    ['source', { branch: 'gh-pages' }], ['html_url', options.url || 'https://example.test/'],
    ['custom_404', true], ['https_enforced', true],
  ]);
  let requestedTimeout;
  const fakeHttps = {
    request(config, receive) {
      requests.push(config);
      const req = new events.EventEmitter();
      req.setTimeout = (ms, handler) => {
        requestedTimeout = ms;
        req.timeoutHandler = handler;
        return req;
      };
      req.destroy = error => req.emit('error', error);
      req.write = () => {};
      req.end = () => queueMicrotask(() => {
        if (options.timeout) {
          req.timeoutHandler();
          return;
        }
        if (options.requestError) {
          req.emit('error', new Error('fixture request failure'));
          return;
        }
        const res = new events.EventEmitter();
        res.statusCode = options.status || httpOk;
        receive(res);
        if (options.responseError) {
          res.emit('error', new Error('fixture response failure'));
        } else if (options.aborted) {
          res.emit('aborted');
        } else {
          res.emit('data', options.raw === undefined ? JSON.stringify(response) : options.raw);
          res.emit('end');
        }
      });
      return req;
    },
  };
  function responseForProbe(entry) {
    const value = (options.probes || ['200', '200'])[probes.length];
    probes.push(entry);
    if (value instanceof Error) {
      throw value;
    }
    return value;
  }
  const modules = {
    fs: {
      readFileSync(filename) {
        assert.equal(filename, '/fixture/.gh_token');
        return 'fixture-only-token';
      },
      existsSync: () => true,
      mkdirSync: () => {},
      writeFileSync: (filename, body) => reports.push({ filename, body: JSON.parse(body) }),
    },
    path,
    https: fakeHttps,
    'child_process': {
      execFileSync: (command, args, config) => responseForProbe({ command, args, config }),
      execSync: command => responseForProbe({ command }),
    },
  };
  const context = {
    require: name => {
      assert.ok(Object.hasOwn(modules, name), `Unexpected module: ${name}`);
      return modules[name];
    },
    process: fakeProcess,
    console: Object.fromEntries(['log', 'error'].map(key => [key, (...args) => output.push(args.join(' '))])),
    queueMicrotask,
  };
  vm.runInNewContext(source, context, { filename: sourcePath });
  return new Promise(resolve => setImmediate(resolve)).then(() => ({
    exitCode: fakeProcess.exitCode, reports, probes, requests, output: output.join('\n'), requestedTimeout,
  }));
}

test('both routes must succeed and the report preserves observed fields', () => exercise().then(result => {
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.reports[0].body.live, { home: '200', services: '200' });
  assert.equal(result.reports[0].body.pages.sourceBranch, 'gh-pages');
  assert.equal(result.probes[1].args.at(-1), 'https://example.test/services/');
  assert.match(result.output, /pages live OK/);
}));

for (const [name, probes] of [
  ['home unavailable', [new Error('fixture curl failure'), '200']],
  ['services unavailable', ['200', new Error('fixture curl failure')]],
  ['services non-200', ['200', '404']],
]) {
  test(name + ' fails while retaining the route report', () => exercise({ probes }).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.reports.length, 1);
    assert.equal(result.probes.length, 2);
    assert.doesNotMatch(result.output, /pages live OK/);
  }));
}

for (const [name, options] of [
  ['GitHub HTTP failure', { status: httpForbidden }],
  ['invalid API JSON', { raw: '{broken' }],
  ['missing site URL', { response: { status: 'built' } }],
  ['request error', { requestError: true }],
  ['response error', { responseError: true }],
  ['aborted response', { aborted: true }],
  ['request timeout', { timeout: true }],
]) {
  test(name + ' fails before claiming route verification', () => exercise(options).then(result => {
    assert.equal(result.exitCode, 1);
    assert.equal(result.reports.length, 0);
    assert.equal(result.probes.length, 0);
    assert.match(result.output, /verify-deploy failed:/);
  }));
}

test('URLs remain one literal curl argument, without shell interpretation', () => {
  const url = 'https://example.test/$(fixture-command)';
  return exercise({ url }).then(result => {
    assert.equal(result.exitCode, 0);
    assert.equal(result.probes[0].command, 'curl');
    assert.equal(result.probes[0].args.at(-1), url);
    assert.equal(result.probes[0].config.timeout, timeoutMs);
    assert.equal(result.requestedTimeout, timeoutMs);
    assert.equal(result.requests[0].headers.Authorization, 'token fixture-only-token');
  });
});
