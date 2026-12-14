'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const sourcePath = path.resolve(__dirname, '../../tools/json-to-typescript-converter/infer.ts');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const helperModule = { exports: {} };
vm.runInNewContext(compiled, { exports: helperModule.exports, module: helperModule });
const { jsonToTypeScript } = helperModule.exports;

function diagnosticsFor(code) {
  const filename = path.resolve(__dirname, 'inferred-fixture.ts');
  const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, types: [] };
  const host = ts.createCompilerHost(options);
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, onError, createNew) => file === filename
    ? ts.createSourceFile(file, code, languageVersion, true)
    : originalGetSourceFile(file, languageVersion, onError, createNew);
  const program = ts.createProgram([filename], options, host);
  return ts.getPreEmitDiagnostics(program).map(diagnostic =>
    ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
}

test('primitive roots produce complete TypeScript declarations', () => {
  for (const [input, expected] of [['null', 'null'], ['true', 'boolean'], ['1', 'number'], ['"text"', 'string']]) {
    assert.equal(jsonToTypeScript(input), `type Root = ${expected};`);
  }
});

test('arbitrary JSON keys remain quoted data and all samples type-check', () => {
  const examples = [
    '{"user-name":"Ada","first name":"Lovelace","0":true,"":null}',
    '{"a\\"; const injected = true; //":"value","line\\nfeed":1,"back\\\\slash":false}',
    '{"__proto__":{"safe":true},"constructor":{},"default":[null,{"a-b":1}]}',
    '{"emoji😀":"ok","nested":{"items":[[1,"two"],[true,null]]}}',
    '[1,"two",true,null,{"a-b":[]},[1,2]]',
    '[]', '{}', 'null', '"text"', 'true', '1',
  ];
  const code = examples.map((input, index) =>
    `namespace Fixture${index} {\n${jsonToTypeScript(input)}\nconst sample: Root = ${input};\n}`).join('\n');
  assert.deepEqual(diagnosticsFor(code), []);
  const generated = ts.createSourceFile('hostile.ts', jsonToTypeScript(examples[1]), ts.ScriptTarget.ES2022, true);
  assert.equal(generated.statements.length, 1);
  assert.equal(generated.statements[0].kind, ts.SyntaxKind.TypeAliasDeclaration);
});

test('mixed arrays retain observed types and reject unobserved ones', () => {
  const generated = jsonToTypeScript('[1,"two",3,"four"]');
  assert.equal(generated, 'type Root = Array<number | string>;');
  assert.deepEqual(diagnosticsFor(`${generated}\nconst valid: Root = [1, "two"];\n// @ts-expect-error booleans were not observed\nconst invalid: Root = [false];`), []);
});

test('empty arrays stay unknown until the caller narrows their elements', () => {
  const generated = jsonToTypeScript('[]');
  assert.equal(generated, 'type Root = unknown[];');
  assert.deepEqual(diagnosticsFor(`${generated}\ndeclare const values: Root;\n// @ts-expect-error unknown cannot silently become string\nconst text: string = values[0];`), []);
});

test('nested object arrays retain required properties and null values', () => {
  const generated = jsonToTypeScript('{"items":[{"id":1,"note":null},{"id":2,"note":null}]}');
  assert.deepEqual(diagnosticsFor(`${generated}\nconst valid: Root = {items: [{id: 3, note: null}]};\n// @ts-expect-error every sampled field remains required\nconst missing: Root = {items: [{id: 3}]};\n// @ts-expect-error null does not become any\nconst wrong: Root = {items: [{id: 3, note: "text"}]};`), []);
});

test('malformed JSON is rejected with a useful error', () => {
  for (const input of ['', '{', '{"a":undefined}', '[1,]', 'not JSON']) {
    assert.throws(() => jsonToTypeScript(input), { message: 'Invalid JSON input' });
  }
});
