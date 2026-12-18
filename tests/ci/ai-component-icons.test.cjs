'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');

const sourcePath = path.resolve(__dirname, '../../src/components/ai-components.tsx');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = typescript.transpileModule(source, {
  fileName: sourcePath,
  compilerOptions: {
    target: typescript.ScriptTarget.ES2022,
    module: typescript.ModuleKind.CommonJS,
  },
});
const exported = {};
vm.runInNewContext(compiled.outputText, { exports: exported }, { filename: sourcePath });

test('the named and default catalog exports retain the same array', () => {
  assert.ok(Array.isArray(exported.AIComponents));
  assert.ok(exported.AIComponents.length > 0);
  assert.equal(exported.default, exported.AIComponents);
});

test('known component identifiers retain their icons', () => {
  const samples = [
    ['task-optimizer', '🎯'],
    ['autonomous-skill-evolution', '🧬'],
    ['quantum-cognitive-agent', '🧠'],
    ['self-healing-knowledge-graph-v2', '🌿'],
    ['meta-cognitive-self-optimization-engine', '🔮'],
  ];
  for (const [id, icon] of samples) {
    assert.equal(exported.getIconForComponent(id), icon, id);
  }
});

test('unknown and object-prototype identifiers use the string fallback', () => {
  const identifiers = ['', 'unknown-component', ...Object.getOwnPropertyNames(Object.prototype)];
  for (const id of identifiers) {
    assert.equal(exported.getIconForComponent(id), '🤖', id);
  }
});

test('every catalog identifier resolves to a nonempty string icon', () => {
  for (const component of exported.AIComponents) {
    const icon = exported.getIconForComponent(component.id);
    assert.equal(typeof icon, 'string', component.id);
    assert.ok(icon.length > 0, component.id);
  }
});
