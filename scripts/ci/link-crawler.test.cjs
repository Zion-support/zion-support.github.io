const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const SCRIPT = process.env.LINK_CRAWLER_SCRIPT || path.join(__dirname, 'link-crawler.cjs');
const TIMEOUT = 5000;
const CRAWL_LIMIT = 120;
const PREVIEW_LIMIT = 20;
const REPORT_LIMIT = 50;

function run(files, setup = () => {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-local-links-'));
  try {
    for (const [name, body] of Object.entries(files)) {
      const target = path.join(directory, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, body);
    }
    setup(directory);
    const result = spawnSync(process.execPath, [SCRIPT], {
      cwd: directory, encoding: 'utf8', timeout: TIMEOUT,
    });
    assert.equal(result.error, undefined);
    return result;
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function field(result, name) {
  const line = result.stdout.split('\n').find((item) => item.startsWith(`${name}=`));
  assert.ok(line, `Missing ${name}: ${result.stdout}\n${result.stderr}`);
  return line.slice(name.length + 1);
}

function clean(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(field(result, 'broken_count'), '0', result.stdout);
}

test('missing static root still fails', () => {
  const result = run({});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /static root not found/);
});

test('out retains priority over docs and public', () => {
  const result = run({ ['out/index.html']: '', ['docs/index.html']: '', ['public/index.html']: '' });
  assert.equal(field(result, 'root'), 'out');
  clean(result);
});

for (const root of ['docs', 'public']) {
  test(`${root} remains an available fallback`, () => {
    const result = run({ [`${root}/index.html`]: '' });
    assert.equal(field(result, 'root'), root);
    clean(result);
  });
}

test('root, directory indexes, flat HTML and extensionless aliases resolve', () => {
  clean(run({
    ['out/index.html']: '<a href="/guide">Guide</a><a href="/page">Page</a><a href="/page.html">HTML</a>',
    ['out/guide/index.html']: '<a href="/">Home</a><a href="/guide/">Guide</a>',
    ['out/page.html']: '',
  }));
});

test('nested indexes resolve relative links from their directory', () => {
  clean(run({
    ['out/index.html']: '<a href="docs/guide/">Guide</a>',
    ['out/docs/index.html']: '',
    ['out/docs/guide/index.html']: '<a href="../">Docs</a><a href="child/">Child</a><a href="../../">Home</a>',
    ['out/docs/guide/child/index.html']: '',
  }));
});

test('external origins, protocol-relative sites and non-HTTP schemes stay outside the local crawl', () => {
  const result = run({
    ['out/index.html']: '<a href="https://example.com/missing">External</a><a href="//example.com/absent">External</a><a href="mailto:team@example.com">Mail</a><a href="tel:+551100000000">Call</a><a href="javascript:void(0)">Script</a>',
  });
  clean(result);
  assert.equal(field(result, 'searched'), '1');
});

test('same-origin absolute links, query strings and fragments resolve to real files', () => {
  clean(run({
    ['out/index.html']: '<a href="https://ziontechgroup.com/guide/?a=1#part">Guide</a><a href="#part">Section</a>',
    ['out/guide/index.html']: '<a href="?q=search#part">Query</a>',
  }));
});

test('single quotes and uppercase href are inspected for real missing targets', () => {
  const result = run({ ['out/index.html']: "<a HREF='/absent/'>Missing</a>" });
  assert.equal(result.status, 0, 'The diagnostic remains advisory; no new release gate.');
  assert.equal(field(result, 'broken_count'), '1', result.stdout);
  assert.match(result.stdout, /^broken=\/absent\/$/m);
});

test('empty HTML and linked non-HTML assets are valid local files', () => {
  clean(run({ ['out/index.html']: '<a href="/manual.pdf">Manual</a>', ['out/manual.pdf']: '%PDF-fixture' }));
});

test('encoded filenames and directory names containing dots resolve', () => {
  clean(run({
    ['out/index.html']: '<a href="/a%20b.html">Space</a><a href="/v1.0/">Version</a>',
    ['out/a b.html']: '',
    ['out/v1.0/index.html']: '',
  }));
});

test('an invalid percent-encoded local path is reported without crashing', () => {
  const result = run({ ['out/index.html']: '<a href="/bad%ZZ">Bad</a>' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^broken=\/bad%ZZ$/m);
});

test('a symlink cannot make an outside file satisfy a local link', () => {
  const result = run({ ['out/index.html']: '<a href="/outside.html">Outside</a>', ['private.html']: 'private fixture' }, (directory) => {
    fs.symlinkSync(path.join(directory, 'private.html'), path.join(directory, 'out/outside.html'));
    fs.symlinkSync(path.join(directory, 'out'), path.join(directory, 'out/cycle'));
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^broken=\/outside.html$/m);
});

test('crawl and preview limits remain bounded', () => {
  const total = CRAWL_LIMIT + 10;
  const links = Array.from({ length: total }, (value, index) => `<a href="/missing-${index}/">Missing</a>`).join('');
  const result = run({ ['out/index.html']: links });
  assert.equal(result.status, 0);
  assert.equal(Number(field(result, 'crawled')), CRAWL_LIMIT);
  assert.equal(Number(field(result, 'broken_count')), REPORT_LIMIT);
  assert.equal(result.stdout.split('\n').filter((line) => line.startsWith('broken=')).length, PREVIEW_LIMIT);
});
