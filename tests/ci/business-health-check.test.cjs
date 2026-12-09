'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');

const sourcePath = path.resolve(__dirname, '../../app/components/BusinessHealthCheck.tsx');
const source = fs.readFileSync(sourcePath, 'utf8');
const compiled = typescript.transpileModule(source, {
  fileName: sourcePath,
  compilerOptions: {
    target: typescript.ScriptTarget.ES2022,
    module: typescript.ModuleKind.CommonJS,
    jsx: typescript.JsxEmit.ReactJSX,
  },
});

function createQuiz() {
  const state = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) { state[index] = initial; }
      const setValue = value => { state[index] = value; };
      return [state[index], setValue];
    },
  };
  const jsx = (type, props) => ({ type, props });
  function loadDependency(name) {
    if (name === 'react') { return react; }
    if (name === 'react/jsx-runtime') { return { jsx, jsxs: jsx }; }
    if (name === 'next/link') { return 'a'; }
    throw new Error(`Unexpected dependency: ${name}`);
  }
  const exported = {};
  vm.runInNewContext(compiled.outputText, { exports: exported, require: loadDependency }, { filename: sourcePath });
  function render() {
    cursor = 0;
    return exported.default();
  }
  return { render };
}

function elements(node) {
  if (Array.isArray(node)) { return node.flatMap(elements); }
  if (!node || typeof node !== 'object') { return []; }
  return [node, ...elements(node.props?.children)];
}

function textContent(node) {
  if (Array.isArray(node)) { return node.map(textContent).join(''); }
  if (node === null || node === undefined || typeof node === 'boolean') { return ''; }
  if (typeof node !== 'object') { return String(node); }
  return textContent(node.props?.children);
}

function finishQuiz(choices) {
  const quiz = createQuiz();
  for (const choice of choices) {
    const options = elements(quiz.render()).filter(element => element.type === 'button');
    assert.equal(options.length, 4);
    options[choice].props.onClick();
  }
  return quiz;
}

test('all lowest or highest answers retain the five category scores and overall result', () => {
  const lowScore = 20;
  for (const [choice, expected, status] of [[0, lowScore, 'POOR'], [3, 100, 'EXCELLENT']]) {
    const view = finishQuiz(Array(10).fill(choice)).render();
    const content = textContent(view);
    assert.match(content, new RegExp(`Overall Health Score${expected}/100`));
    for (const category of ['Security', 'Automation', 'Data', 'Cloud', 'AI']) {
      assert.ok(content.includes(`${category}${status}Score${expected}/100`));
    }
  }
});

test('category status boundaries and recommendation visibility are preserved', () => {
  const scenarios = [
    { choices: [0, 0], score: 20, status: 'POOR', recommend: true },
    { choices: [0, 1], score: 40, status: 'FAIR', recommend: true },
    { choices: [1, 1], score: 60, status: 'GOOD', recommend: true },
    { choices: [2, 2], score: 80, status: 'EXCELLENT', recommend: false },
  ];
  for (const scenario of scenarios) {
    const view = finishQuiz([...scenario.choices, ...Array(8).fill(3)]).render();
    const content = textContent(view);
    assert.ok(content.includes(`Security${scenario.status}Score${scenario.score}/100`));
    assert.equal(content.includes('AI Cybersecurity Monitor - Real-time threat detection'), scenario.recommend);
  }
});

test('retaking the assessment clears results and returns to the first question', () => {
  const quiz = finishQuiz(Array(10).fill(3));
  const reset = elements(quiz.render()).find(element => element.type === 'button');
  reset.props.onClick();
  const view = quiz.render();
  assert.ok(textContent(view).includes('Question 1 of 10'));
  assert.ok(!textContent(view).includes('Your Business Health Report'));
});

test('the email handoff keeps the existing recipient and includes Commercial', () => {
  const view = finishQuiz(Array(10).fill(3)).render();
  const emailLink = elements(view).find(element => element.type === 'a' && element.props.href?.startsWith('mailto:'));
  const url = new URL(emailLink.props.href);
  assert.equal(url.pathname, 'kleber@ziontechgroup.com');
  assert.equal(url.searchParams.get('cc'), 'commercial@ziontechgroup.com');
  assert.equal(url.searchParams.get('subject'), 'Business Health Check Follow-up');
  assert.ok(textContent(view).includes('Continue by email'));
});
