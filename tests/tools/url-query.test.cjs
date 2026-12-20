'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const sourcePath = path.join(__dirname, '../../tools/url-encoder-decoder/query.ts');
const compiled = ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exported = {};
vm.runInNewContext(compiled.outputText, { exports: exported });
const { transformQuery } = exported;

test('encodes the advertised query example without swallowing its second field', () => {
  const encoded = transformQuery('name=John Doe&email=user@example.com', 'encode');
  assert.equal(encoded, 'name=John%20Doe&email=user%40example.com');
  assert.deepEqual(Array.from(new URLSearchParams(encoded)), [
    ['name', 'John Doe'], ['email', 'user@example.com'],
  ]);
});

test('query decoding treats plus as space and percent-encoded plus as literal', () => {
  assert.equal(transformQuery('first+name=John+Doe&expression=a%2Bb', 'decode'),
    'first name=John Doe&expression=a+b');
});

test('preserves repeated keys, empty values, bare fields and empty separators', () => {
  const input = 'tag=one&tag=two&&flag&empty=&=value&';
  assert.equal(transformQuery(input, 'encode'), input);
  assert.equal(transformQuery(input, 'decode'), input);
});

test('splits only the first equals sign in a field', () => {
  assert.equal(transformQuery('equation=x=y=z&other=ok', 'encode'),
    'equation=x%3Dy%3Dz&other=ok');
  assert.equal(transformQuery('equation=x%3Dy%3Dz&other=ok', 'decode'),
    'equation=x=y=z&other=ok');
});

test('supports multiple query batches separated by new lines', () => {
  const input = 'name=João Silva\ncity=São Paulo&lang=pt\n';
  const encoded = 'name=Jo%C3%A3o%20Silva\ncity=S%C3%A3o%20Paulo&lang=pt\n';
  assert.equal(transformQuery(input, 'encode'), encoded);
  assert.equal(transformQuery(encoded, 'decode'), input);
});

test('does not split encoded separators until after the fields are parsed', () => {
  assert.equal(transformQuery('a%3Db=x%26y&literal=%2526&hash=%23', 'decode'),
    'a=b=x&y&literal=%26&hash=#');
});

test('round trips Unicode, literal plus, percent and extra equals values', () => {
  const input = 'emoji=🔧&plus=a+b&percent=50%&equation=a=b&empty=';
  const encoded = transformQuery(input, 'encode');
  assert.equal(transformQuery(encoded, 'decode'), input);
  assert.deepEqual(Array.from(new URLSearchParams(encoded)), [
    ['emoji', '🔧'], ['plus', 'a+b'], ['percent', '50%'],
    ['equation', 'a=b'], ['empty', ''],
  ]);
});

test('preserves strict error behavior for invalid percent escapes and UTF-16', () => {
  for (const input of ['name=%', 'name=%ZZ', 'name=%C3%28']) {
    assert.throws(() => transformQuery(input, 'decode'), { name: 'URIError' });
  }
  assert.throws(() => transformQuery('name=\uD800', 'encode'), { name: 'URIError' });
});

test('accepts empty input and encodes whitespace without trimming values', () => {
  assert.equal(transformQuery('', 'encode'), '');
  assert.equal(transformQuery('', 'decode'), '');
  assert.equal(transformQuery(' key = value ', 'encode'), '%20key%20=%20value%20');
});
