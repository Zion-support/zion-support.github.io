'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { fileURLToPath, pathToFileURL } = require('node:url');
const vm = require('node:vm');

const smokePath = path.join(__dirname, 'security-tooling-smoke.mjs');
const smokeSource = readFileSync(smokePath, 'utf8');
const fixturePort = 3210;
const pngPayloadSize = 128;
const okStatus = 200;
const forbiddenStatus = 403;
const notFoundStatus = 404;

// Execute the actual smoke entry point without network, browser or filesystem
// side effects. The separate workflow still runs Storybook and both protocols.
function runSmoke(faults = []) {
  const failures = new Set(faults);
  const state = { created: [], removed: [], launched: [], closed: [], stdout: [], count: 2 };
  const fail = (stage, value) => failures.has(stage)
    ? Promise.reject(new Error(`${stage} failed`)) : Promise.resolve(value);
  const readFile = (filename) => {
    if (filename.endsWith('/node_modules/storybook/package.json')) {
      return fail('package', JSON.stringify({ version: 'fixture', bin: 'bin/index.cjs' }));
    }
    if (filename.endsWith('/index.json')) {
      const entries = failures.has('index') ? {} : Object.fromEntries([
        ['validation-dependency--interactive', {}],
      ]);
      return Promise.resolve(JSON.stringify({ entries }));
    }
    return fail(filename.endsWith('/missing') ? 'missing' : 'asset', 'fixture content');
  };
  const server = {
    listening: false,
    listen() { this.listening = true; },
    address: () => ({ port: fixturePort }),
    close(callback) {
      state.serverClosed = true;
      this.listening = false;
      callback(failures.has('serverClose') ? new Error('serverClose failed') : undefined);
    },
  };
  const puppeteer = {
    launch({ protocol }) {
      state.launched.push(protocol);
      const listeners = new Map();
      const page = {
        on: (event, callback) => listeners.set(event, callback),
        goto() {
          if (failures.has('pageError')) {
            listeners.get('pageerror')(new Error('pageError failed'));
          }
          return fail('navigation');
        },
        waitForSelector: () => fail('selector'),
        $eval: (selector, evaluate) => Promise.resolve(evaluate({
          textContent: failures.has('initialCount') ? 'wrong' : String(state.count),
        })),
        click() { state.count++; return fail('click'); },
        waitForFunction: (evaluate) => fail('interaction', assert.equal(evaluate(), true)),
        screenshot: () => fail('screenshot', failures.has('png') ? Buffer.alloc(pngPayloadSize)
          : Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(pngPayloadSize)])),
      };
      state.count = 2;
      return fail(`launch-${protocol}`, {
        newPage: () => fail('newPage', page),
        version: () => fail('version', 'fixture browser'),
        close() { state.closed.push(protocol); return fail('browserClose'); },
      });
    },
  };
  const mockConsole = { log: (line) => state.stdout.push(`${line}\n`) };
  const context = vm.createContext({
    ...Object.fromEntries([['Buffer', Buffer]]), URL, console: mockConsole,
    process: { execPath: process.execPath, version: process.version, env: {},
      stdout: { write: (text) => state.stdout.push(text) } },
    document: { querySelector: () => ({ textContent: String(state.count) }) },
  });
  const modules = new Map([
    ['node:assert/strict', { default: assert }],
    ['node:events', { once: () => fail('listen') }],
    ['node:http', { createServer: (handler) => { state.handler = handler; return server; } }],
    ['node:fs/promises', {
      mkdtemp(prefix) {
        const stage = state.created.length === 0 ? 'configDirectory' : 'outputDirectory';
        if (failures.has(stage)) {
          return Promise.reject(new Error(`${stage} failed`));
        }
        const directory = `${prefix}fixture`;
        state.created.push(directory);
        return Promise.resolve(directory);
      },
      readFile,
      writeFile: () => fail('write'),
      rm(directory) {
        state.removed.push(directory);
        return fail(directory === state.created[0] ? 'removeConfig' : 'removeOutput');
      },
    }],
    ['node:os', { default: { tmpdir: () => '/tmp' } }],
    ['node:path', { default: path }],
    ['node:child_process', { spawnSync: () => ({
      status: failures.has('build') ? 1 : 0,
      error: failures.has('spawn') ? new Error('spawn failed') : undefined,
    }) }],
    ['node:url', { fileURLToPath }],
    ['puppeteer', { default: puppeteer }],
  ]);
  const smokeModule = new vm.SourceTextModule(smokeSource, {
    context, identifier: smokePath,
    initializeImportMeta(meta) { meta.url = pathToFileURL(smokePath).href; },
  });
  return smokeModule.link((specifier) => {
    assert.ok(modules.has(specifier), `Unexpected smoke dependency: ${specifier}`);
    const exports = modules.get(specifier);
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [name, value] of Object.entries(exports)) {
        this.setExport(name, value);
      }
    }, { context });
  }).then(() => smokeModule.evaluate()).then(() => state, (error) => ({ ...state, error }));
}

function errorMessages(error) {
  const messages = [String(error?.message || error)];
  for (const nested of error?.errors || []) {
    messages.push(errorMessages(nested));
  }
  if (error?.cause) {
    messages.push(errorMessages(error.cause));
  }
  return messages.join('\n');
}

test('successful smoke preserves protocol results and releases every resource', () => runSmoke().then((state) => {
  assert.equal(state.error, undefined);
  assert.deepEqual(state.launched, ['cdp', 'webDriverBiDi']);
  assert.deepEqual(state.closed, state.launched);
  assert.deepEqual(state.removed, state.created);
  assert.equal(state.serverClosed, true);
  assert.equal(state.stdout.length, 3);
  const summary = JSON.parse(state.stdout[2]);
  assert.equal(summary.storybook, 'fixture');
  assert.deepEqual(summary.results, state.stdout.slice(0, 2).map((line) => JSON.parse(line)));
}));

for (const stage of ['write', 'package', 'spawn', 'build', 'index', 'listen', 'launch-cdp',
  'launch-webDriverBiDi', 'newPage', 'navigation', 'selector', 'initialCount', 'click',
  'interaction', 'screenshot', 'png', 'pageError', 'version', 'browserClose']) {
  test(`a ${stage} failure remains a failure after cleanup`, () => runSmoke([stage]).then((state) => {
    assert.ok(state.error, `${stage} must not be reported as success`);
    assert.deepEqual(state.removed, state.created);
    const createdBrowsers = state.launched.filter((protocol) => stage !== `launch-${protocol}`);
    assert.deepEqual(state.closed, createdBrowsers);
  }));
}

test('failure while creating the second directory releases the first', () => runSmoke(['outputDirectory']).then((state) => {
  assert.match(errorMessages(state.error), /outputDirectory failed/);
  assert.equal(state.created.length, 1);
  assert.deepEqual(state.removed, state.created);
}));

test('failure before creating any directory never attempts removal', () => runSmoke(['configDirectory']).then((state) => {
  assert.match(errorMessages(state.error), /configDirectory failed/);
  assert.deepEqual(state.created, []);
  assert.deepEqual(state.removed, []);
}));

test('browser closure preserves an earlier assertion or request failure', () => runSmoke(['navigation', 'browserClose']).then((state) => {
  assert.match(errorMessages(state.error), /navigation failed/);
  assert.match(errorMessages(state.error), /browserClose failed/);
  assert.deepEqual(state.closed, ['cdp']);
  assert.deepEqual(state.removed, state.created);
}));

for (const stage of ['serverClose', 'removeConfig', 'removeOutput']) {
  test(`${stage} failure is reported and does not skip other cleanup`, () => runSmoke([stage]).then((state) => {
    assert.match(errorMessages(state.error), new RegExp(`${stage} failed`));
    assert.equal(state.serverClosed, true);
    assert.deepEqual(state.removed, state.created);
  }));
}

test('primary and independent cleanup failures are all retained', () => runSmoke([
  'navigation', 'browserClose', 'serverClose', 'removeConfig', 'removeOutput',
]).then((state) => {
  for (const stage of ['navigation', 'browserClose', 'serverClose', 'removeConfig', 'removeOutput']) {
    assert.match(errorMessages(state.error), new RegExp(`${stage} failed`));
  }
  assert.deepEqual(state.removed, state.created);
}));

function request(handler, url) {
  const response = {
    status: okStatus,
    headers: new Map(),
    writeHead(status) { this.status = status; return this; },
    setHeader(name, value) { this.headers.set(name, value); },
    end(content) { this.content = content; },
  };
  return handler({ url }, response).then(() => response);
}

test('fixture server keeps MIME types, fallback and traversal rejection', () => runSmoke().then((state) => {
  assert.equal(state.error, undefined);
  const requests = new Map([
    ['/style.css', 'text/css'], ['/index.html', 'text/html'], ['/bundle.js', 'application/javascript'],
    ['/index.json', 'application/json'], ['/module.mjs', 'application/javascript'],
    ['/image.png', 'image/png'], ['/image.svg', 'image/svg+xml'],
    ['/font.woff', 'font/woff'], ['/font.woff2', 'font/woff2'], ['/unknown.bin', 'application/octet-stream'],
  ]);
  return Promise.all(Array.from(requests, ([url, expected]) => request(state.handler, url).then((response) => {
    assert.equal(response.headers.get('Content-Type'), expected);
    assert.equal(response.status, okStatus);
  }))).then(() => request(state.handler, '/..%2Fsecret')).then((response) => {
    assert.equal(response.status, forbiddenStatus);
  });
}));

test('missing fixture files keep the 404 response', () => runSmoke(['missing']).then((state) =>
  request(state.handler, '/missing').then((response) => {
    assert.equal(response.status, notFoundStatus);
  })));
