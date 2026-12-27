const assert = require('node:assert/strict');
const test = require('node:test');
const { transformSource } = require('./migrate-json-ld.cjs');

const originalScript = '<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />';
const helperImport = "import { escapeJsonLd } from '@/utils/serialize-json-ld';";

test('keeps client directive, props and JSON.stringify arguments; adds one import', () => {
  const source = "'use client';\nimport React from 'react';\nconst data = {};\nexport default function Page() { return <script id=\"schema\" nonce={nonce} suppressHydrationWarning type=\"application/ld+json\" dangerouslySetInnerHTML={{ __html: JSON.stringify(data, replacer, 2) }} />; }\n";
  const result = transformSource(source);
  assert.equal(result.convertedScripts, 1);
  assert.ok(result.source.startsWith("'use client';\nimport React from 'react';\n"));
  assert.ok(result.source.includes(helperImport));
  assert.ok(result.source.includes('<script id="schema" nonce={nonce} suppressHydrationWarning type="application/ld+json">{escapeJsonLd(JSON.stringify(data, replacer, 2))}</script>'));
  assert.equal(result.source.split(helperImport).length, 2);
  assert.deepEqual(transformSource(result.source), { source: result.source, convertedScripts: 0 });
});

test('preserves existing string replacement, whitespace arguments and paired tags', () => {
  const expression = "JSON.stringify(data, null, '\\t').replace(/</g, '\\\\u003c')";
  const source = `<script type={'application/ld+json'} dangerouslySetInnerHTML={{ __html: ${expression} }}>\n</script>`;
  const result = transformSource(source);
  assert.equal(result.convertedScripts, 1);
  assert.ok(result.source.includes(`>{escapeJsonLd(${expression})}</script>`));
});

test('converts multiple JSON-LD tags while leaving HTML and executable scripts byte-identical', () => {
  const unrelated = '<div dangerouslySetInnerHTML={{ __html: markup }} /><script dangerouslySetInnerHTML={{ __html: code }} />';
  const source = `const view = <>${originalScript}${unrelated}${originalScript}</>;`;
  const result = transformSource(source);
  assert.equal(result.convertedScripts, 2);
  assert.ok(result.source.includes(unrelated));
  assert.equal(result.source.split(helperImport).length, 2);
});

test('reuses an existing helper import and retains CRLF outside transformed nodes', () => {
  const source = `${helperImport}\r\nconst view = ${originalScript};\r\n`;
  const result = transformSource(source);
  assert.equal(result.source.split(helperImport).length, 2);
  assert.ok(result.source.startsWith(helperImport + '\r\n'));
  assert.ok(result.source.endsWith(';\r\n'));
});

test('preserves comments, BOM and a server directive before the import', () => {
  const source = '\uFEFF// copyright\n\'use server\';\nconst view = ' + originalScript + ';';
  const result = transformSource(source);
  assert.ok(result.source.startsWith('\uFEFF// copyright\n\'use server\';\n' + helperImport));
});

test('leaves dynamic and non-JSON-LD script types alone', () => {
  for (const type of ['type={contentType}', 'type="text/javascript"', 'type="application/json"']) {
    const source = originalScript.replace('type="application/ld+json"', type);
    assert.deepEqual(transformSource(source), { source, convertedScripts: 0 });
  }
});

const refused = [
  ['spread attributes', originalScript.replace('type=', '{...props} type=')],
  ['duplicate type', originalScript.replace('type=', 'type="text/javascript" type=')],
  ['duplicate dangerous attribute', originalScript.replace('type=', 'dangerouslySetInnerHTML={{ __html: JSON.stringify(other) }} type=')],
  ['existing children', originalScript.replace(' />', '>already here</script>')],
  ['explicit children attribute', originalScript.replace('type=', 'children={existing} type=')],
  ['props evaluated after serialization', originalScript.replace(' />', ' data-x={data.name = "changed"} />')],
  ['unknown payload', originalScript.replace('{{ __html: JSON.stringify(data) }}', '{payload}')],
  ['extra object property', originalScript.replace('__html:', 'extra: compute(), __html:')],
  ['arbitrary HTML expression', originalScript.replace('JSON.stringify(data)', 'markup')],
  ['helper name collision', 'const escapeJsonLd = other;\n' + originalScript],
  ['helper shadowing', helperImport + '\nfunction Page(escapeJsonLd) { return ' + originalScript + '; }'],
  ['aliased helper import', "import { escapeJsonLd as alias } from '@/utils/serialize-json-ld';\n" + originalScript],
  ['type-only helper import', "import type { escapeJsonLd } from '@/utils/serialize-json-ld';\n" + originalScript],
  ['local JSON variable', 'const JSON = replacement;\n' + originalScript],
  ['local JSON parameter', 'function Page(JSON) { return ' + originalScript + '; }'],
  ['local JSON destructuring', 'const { JSON } = replacement;\n' + originalScript],
  ['syntax error', 'function { ' + originalScript],
];
for (const [description, source] of refused) {
  test('refuses ' + description, () => {
    assert.throws(() => transformSource(source), /Refusing|Ambiguous|already has|Unsupported|collision|last attribute|Local JSON binding/);
  });
}
