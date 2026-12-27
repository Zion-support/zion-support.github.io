'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { format } = require('node:util');
const { test } = require('node:test');

// Execute the actual CLI in an isolated VM. Every filesystem operation is fake.
const sourcePath = process.env.ZION_SERVICE_INDEX_SOURCE || path.join(__dirname, 'generate_service_index.cjs');
const source = fs.readFileSync(sourcePath, 'utf8');
const fixtureRoot = path.resolve('/service-index-fixture');
const fixtureDate = '2026-12-08T00:00:00.000Z';
const supplementLimit = 1200;

function execute(options = {}) {
  const stdout = [];
  const stderr = [];
  const writes = [];
  const reads = [];
  const html = options.html || {};
  let exitCode = 0;
  const stop = new Error('fixture process exit');
  const filesystem = {
    readFileSync(file) {
      reads.push(file);
      if (file.endsWith('servicesData.json')) {
        if (options.catalogError) { throw options.catalogError; }
        return options.rawCatalog === undefined ? JSON.stringify(options.catalog || []) : options.rawCatalog;
      }
      const slug = path.basename(path.dirname(file));
      if (html[slug] instanceof Error) { throw html[slug]; }
      return html[slug] || '';
    },
    readdirSync() {
      if (options.directoryError) { throw options.directoryError; }
      return options.directories || Object.keys(html);
    },
    statSync(file) {
      const slug = path.basename(file) === 'index.html' ? path.basename(path.dirname(file)) : path.basename(file);
      if ((options.statErrors || []).includes(slug)) { throw new Error('stat unavailable'); }
      return {
        isDirectory: () => !(options.notDirectories || []).includes(slug),
        isFile: () => !(options.notFiles || []).includes(slug),
      };
    },
    mkdirSync() {
      if (options.mkdirError) { throw options.mkdirError; }
    },
    writeFileSync(file, content) {
      if (options.writeError) { throw options.writeError; }
      writes.push({ file, content });
    },
  };
  const context = vm.createContext({
    require(name) {
      if (name === 'fs') { return filesystem; }
      if (name === 'path') { return path; }
      throw new Error(`Unexpected dependency: ${name}`);
    },
    process: {
      stdout: { write: value => stdout.push(value) },
      exit(code) { exitCode = code; throw stop; },
    },
    console: {
      log: (...values) => stdout.push(`${format(...values)}\n`),
      warn: (...values) => stderr.push(`${format(...values)}\n`),
      error: (...values) => stderr.push(`${format(...values)}\n`),
    },
  });
  Object.assign(context, Object.fromEntries([
    ['__dirname', path.join(fixtureRoot, 'scripts')],
    ['Date', class { toISOString() { return fixtureDate; } }],
  ]));
  try {
    vm.runInContext(source, context, { filename: sourcePath });
  } catch (error) {
    if (error !== stop) { throw error; }
  }
  return {
    stdout: stdout.join(''), stderr: stderr.join(''), writes, reads, exitCode,
    globalCategory: Object.hasOwn(context, 'cat'),
    index: writes.length ? JSON.parse(writes[0].content) : null,
  };
}

test('JSON schema, sorted IDs, categories, prices and content are preserved', () => {
  const result = execute({ catalog: [
    { id: 'it-z', title: 'IT', pricing: { basic: '10', pro: '20', enterprise: '30' }, features: ['F'], benefits: ['B'], popular: true },
    null, {}, { id: 'cloud-a', title: 'Cloud', description: 'Description', category: 'custom', href: '/custom' },
  ] });
  assert.equal(result.exitCode, 0);
  assert.equal(result.writes.length, 1);
  assert.equal(result.writes[0].file, path.join(fixtureRoot, 'out', 'service-index.json'));
  assert.deepEqual(result.index, {
    generated: fixtureDate, count: 2, categories: { it: 1, custom: 1 },
    services: [
      { id: 'cloud-a', title: 'Cloud', description: 'Description', category: 'custom', basic: '', pro: '', enterprise: '', popular: false, features: [], benefits: [], href: '/custom', source: 'json' },
      { id: 'it-z', title: 'IT', description: '', category: 'it', basic: '10', pro: '20', enterprise: '30', popular: true, features: ['F'], benefits: ['B'], href: '/services/it-z', source: 'json' },
    ],
  });
});

test('wrapped catalog and duplicate JSON IDs retain the existing last-entry policy', () => {
  const result = execute({ catalog: { services: [{ id: 'ai-a', title: 'Old' }, { id: 'ai-a', title: 'New' }] } });
  assert.equal(result.index.count, 1);
  assert.equal(result.index.services[0].title, 'New');
});

test('HTML-only services retain title, description, category and fallback features', () => {
  const result = execute({ html: Object.fromEntries([['cloud-extra', '<title>Cloud Extra | Zion Tech Group | Zion Tech Group</title><meta name="description" content="A &amp; B &#x27;C&#x27;">']]) });
  const service = result.index.services[0];
  assert.equal(service.title, 'Cloud Extra');
  assert.equal(service.description, "A & B 'C'");
  assert.equal(service.category, 'cloud');
  assert.equal(service.source, 'html');
  assert.deepEqual(service.features, ['Auto-scaling', 'Regional redundancy', 'Cost alerts', 'Infrastructure as code']);
});

test('JSON entries are authoritative over matching HTML', () => {
  const result = execute({ catalog: [{ id: 'ai-one', title: 'Canonical' }], html: Object.fromEntries([['ai-one', new Error('must not read')]]) });
  assert.equal(result.index.services[0].title, 'Canonical');
  assert.equal(result.reads.filter(file => file.endsWith('index.html')).length, 0);
});

test('final diagnostic reports the actual count of unreadable HTML files', () => {
  const result = execute({ html: Object.fromEntries([['ai-a', new Error('read failure A')], ['it-b', new Error('read failure B')]]) });
  assert.match(result.stdout, /Phase 3b: HTML supplement done \(errors: 2\)/);
  assert.match(result.stdout, /HTML read errors: 2\n/);
  assert.equal(result.index.count, 2);
  assert.equal(result.exitCode, 0);
});

test('HTML category inference does not create a global variable', () => {
  const result = execute({ html: Object.fromEntries([['security-extra', '']]) });
  assert.equal(result.globalCategory, false);
  assert.equal(result.index.services[0].category, 'security');
});

test('empty catalog and missing title keep existing fallback behavior', () => {
  const result = execute({ html: Object.fromEntries([['unknown-extra', '']]) });
  assert.equal(result.index.services[0].title, 'unknown extra');
  assert.equal(result.index.services[0].description, 'Advanced unknown extra service by Zion Tech Group.');
  assert.equal(result.index.services[0].category, 'ai');
});

test('HTML supplement is included at the current catalog size boundary', () => {
  const catalog = Array.from({ length: supplementLimit }, (unused, index) => ({ id: `ai-${index}`, title: 'Fixture' }));
  const result = execute({ catalog, html: Object.fromEntries([['it-extra', '']]) });
  assert.equal(result.index.count, supplementLimit + 1);
  assert.match(result.stdout, /HTML read errors: 0/);
});

test('HTML supplement is skipped above the existing catalog size limit', () => {
  const catalog = Array.from({ length: supplementLimit + 1 }, (unused, index) => ({ id: `ai-${index}`, title: 'Fixture' }));
  const result = execute({ catalog, html: Object.fromEntries([['it-extra', new Error('must not read')]]) });
  assert.equal(result.index.count, supplementLimit + 1);
  assert.equal(result.reads.filter(file => file.endsWith('index.html')).length, 0);
  assert.match(result.stdout, /HTML supplement skipped for speed/);
  assert.doesNotMatch(result.stdout, /HTML read errors:/);
});

test('unreadable and malformed catalogs preserve the HTML fallback and warning', () => {
  for (const options of [{ catalogError: new Error('catalog unavailable') }, { rawCatalog: '{bad' }]) {
    const result = execute({ ...options, html: Object.fromEntries([['ai-fallback', '']]) });
    assert.equal(result.index.count, 1);
    assert.equal(result.index.services[0].source, 'html');
    assert.match(result.stderr, /servicesData.json unreadable/);
  }
});

test('unreadable service directory preserves JSON output and its warning', () => {
  const result = execute({ catalog: [{ id: 'it-one', title: 'One' }], directoryError: new Error('directory unavailable') });
  assert.equal(result.index.count, 1);
  assert.match(result.stderr, /cannot read out\/services/);
});

test('hidden, non-directory, missing HTML and stat-error entries remain excluded', () => {
  const result = execute({
    directories: ['.hidden', 'index.txt', 'not-directory', 'not-html', 'unreadable', 'ai-valid'],
    notDirectories: ['not-directory'], notFiles: ['not-html'], statErrors: ['unreadable'],
  });
  assert.deepEqual(result.index.services.map(service => service.id), ['ai-valid']);
});

test('mkdir and write failures preserve the fatal diagnostic and nonzero exit', () => {
  for (const options of [{ mkdirError: new Error('mkdir denied') }, { writeError: new Error('write denied') }]) {
    const result = execute(options);
    assert.equal(result.exitCode, 1);
    assert.equal(result.writes.length, 0);
    assert.match(result.stderr, /FATAL writing output: (mkdir|write) denied/);
  }
});

test('unexpected catalog shape remains a failure rather than a successful empty index', () => {
  const result = execute({ catalog: { services: {} } });
  assert.equal(result.exitCode, 1);
  assert.equal(result.writes.length, 0);
  assert.match(result.stderr, /not iterable/);
});
