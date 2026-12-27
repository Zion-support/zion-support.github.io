'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const { Linter: linterConstructor, ESLint: eslintConstructor } = require('eslint');
const parser = require('@typescript-eslint/parser');
const plugin = require('../../eslint-rules/autonomous.cjs');

function messages(code, rule) {
  const linter = new linterConstructor();
  const result = linter.verify(code, [{
    files: ['**/*.tsx'],
    languageOptions: {
      parser, ecmaVersion: 'latest', sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    // eslint-disable-next-line @typescript-eslint/naming-convention -- This is the fixed plugin registration ID.
    plugins: { 'zion-autonomous': plugin },
    rules: { ['zion-autonomous/' + rule]: 'error' },
  }], { filename: 'fixture.tsx' });
  assert.equal(result.some((item) => item.fatal), false, JSON.stringify(result));
  return result;
}

const safeHtml = [
  'element.textContent = value;',
  'const current = element.innerHTML;',
  'const payload = { innerHTML: value };',
  'const view = <div>{value}</div>;',
  'element.setAttribute("title", value);',
];
const unsafeHtml = [
  'element.innerHTML = value;',
  'element.innerHTML += value;',
  'element["innerHTML"] = value;',
  'element[`innerHTML`] = value;',
  'element.outerHTML = value;',
  'element.insertAdjacentHTML("beforeend", value);',
  'element["insertAdjacentHTML"]("beforeend", value);',
  'element?.insertAdjacentHTML("beforeend", value);',
  'const view = <div dangerouslySetInnerHTML={{ __html: value }} />;',
  // A function named sanitize is not proof of a reviewed sanitization boundary.
  'element.innerHTML = sanitize(value);',
];
for (const code of safeHtml) {
  test('HTML guard accepts safe operation: ' + code, () => {
    assert.equal(messages(code, 'no-inner-html').length, 0);
  });
}
for (const code of unsafeHtml) {
  test('HTML guard flags sink: ' + code, () => {
    const result = messages(code, 'no-inner-html');
    assert.equal(result.length, 1);
    assert.equal(result[0].messageId, 'sink');
  });
}

const safeAsync = [
  'async function load() { try { await fetch("/api"); } catch (error) { report(error); } }',
  'async function load() { await fetch("/api").catch(report); }',
  'async function load() { await fetch("/api").then(use, report); }',
  'async function load() { try { for await (const item of stream) { consume(item); } } catch (error) { report(error); } }',
  'fetch("/api").catch(report);',
  'fetch("/api").catch(makeHandler());',
  'fetch("/api").then(use, report);',
  'fetch("/api").then(use).catch(report);',
  'void fetch("/api").catch(report);',
  'function load() { return fetch("/api"); }',
  'async function load() { try { await fetch("/api"); } catch (error) { await log(error).catch(report); } }',
  'async function load() { try { try { fail(); } finally { await fetch("/api"); } } catch (error) { report(error); } }',
  'function fetch() { return 1; } fetch();',
  'function Promise() {} new Promise();',
  'const action = () => 1; action();',
  'async function action() {} action().catch(report);',
  'const action = async () => {}; action().catch(report);',
];
const unsafeAsync = [
  ['async function load() { await fetch("/api"); }', 'awaitCatch'],
  ['async function load() { try { await fetch("/api"); } finally { cleanup(); } }', 'awaitCatch'],
  ['try { const load = async () => { await fetch("/api"); }; } catch (error) { report(error); }', 'awaitCatch'],
  ['async function load() { try { fail(); } catch (error) { await fetch("/api"); } }', 'awaitCatch'],
  ['async function load() { try { fail(); } catch (error) { report(error); } finally { await fetch("/api"); } }', 'awaitCatch'],
  ['async function load() { await fetch("/api").catch(); }', 'awaitCatch'],
  ['async function load() { await fetch("/api").then(use); }', 'awaitCatch'],
  ['async function load() { await fetch("/api").then(use, undefined); }', 'awaitCatch'],
  ['async function load() { await fetch("/api").catch(null); }', 'awaitCatch'],
  ['async function load() { await fetch("/api").catch({}); }', 'awaitCatch'],
  ['async function load() { await fetch("/api").catch(report).then(use); }', 'awaitCatch'],
  ['async function load() { for await (const item of stream) { consume(item); } }', 'awaitCatch'],
  ['fetch("/api");', 'floating'],
  ['void fetch("/api");', 'floating'],
  ['try { fetch("/api"); } catch (error) { report(error); }', 'floating'],
  ['fetch("/api").then(use);', 'floating'],
  ['fetch("/api").catch();', 'floating'],
  ['fetch("/api").catch(undefined);', 'floating'],
  ['fetch("/api").catch({});', 'floating'],
  ['fetch("/api").catch([]);', 'floating'],
  ['fetch("/api").catch(1 + 1);', 'floating'],
  ['fetch("/api").then(undefined, {});', 'floating'],
  ['fetch("/api").finally(cleanup);', 'floating'],
  ['Promise.resolve(value);', 'floating'],
  ['Promise.all(tasks);', 'floating'],
  ['new Promise(resolve => resolve(value));', 'floating'],
  ['async function action() {} action();', 'floating'],
  ['const action = async () => {}; action();', 'floating'],
  ['const action = async function () {}; action();', 'floating'],
];
for (const code of safeAsync) {
  test('Async guard accepts handling: ' + code, () => {
    assert.deepEqual(messages(code, 'require-async-try-catch'), []);
  });
}
for (const [code, messageId] of unsafeAsync) {
  test('Async guard rejects unhandled path: ' + code, () => {
    const result = messages(code, 'require-async-try-catch');
    assert.equal(result.length, 1);
    assert.equal(result[0].messageId, messageId);
  });
}

const root = path.resolve(__dirname, '../..');
const eslint = new eslintConstructor({ cwd: root, overrideConfigFile: path.join(root, '.eslintrc-autonomous.cjs') });

test('production configuration loads under installed ESLint and retains intended severities', () => {
  return eslint.calculateConfigForFile(path.join(root, 'app/lint-fixture.ts')).then((config) => {
    for (const name of ['no-eval', 'no-new-func', 'zion-autonomous/no-inner-html',
      'zion-autonomous/require-async-try-catch', '@typescript-eslint/no-explicit-any', 'curly']) {
      assert.equal(config.rules[name][0], 2, name);
    }
    assert.equal(config.rules['@typescript-eslint/no-unused-vars'][0], 1);
    assert.equal(config.rules['no-console'][0], 1);
    assert.equal(config.rules['@next/next/no-sync-scripts'][0], 2);
    assert.equal(config.rules['@next/next/no-html-link-for-pages'][0], 0);
    assert.ok(config.rules['@typescript-eslint/ban-ts-comment']);
    assert.equal(config.languageOptions.parserOptions.project, undefined);
  });
});

test('production configuration yields a clean result for a valid module', () => {
  return eslint.lintText('export const ready = true;', { filePath: 'app/lint-fixture.ts' }).then(([result]) => {
    assert.equal(result.errorCount, 0, JSON.stringify(result.messages));
    assert.equal(result.warningCount, 0, JSON.stringify(result.messages));
  });
});

for (const code of [
  'export default function Page() { return <main>Fixture</main>; }',
  'function Page() { return <main>Fixture</main>; } export default Page;',
]) {
  test('Next route permits its default-exported Page component: ' + code, () => {
    return eslint.lintText(code, { filePath: 'app/naming-fixture/page.tsx' }).then(([result]) => {
      assert.equal(result.errorCount, 0, JSON.stringify(result.messages));
      assert.equal(result.warningCount, 0, JSON.stringify(result.messages));
    });
  });
}

const rejectedPageNames = [
  ['app/naming-fixture/page.tsx', 'export function Page() { return 1; } export default function renderPage() { return <main>{Page()}</main>; }'],
  ['app/naming-fixture/page.tsx', 'function Page() { return 1; } export default function renderPage() { return <main>{Page()}</main>; }'],
  ['app/naming-fixture/page.tsx', 'export default function Page() { function Page() { return 1; } return <main>{Page()}</main>; }'],
  ['app/naming-fixture/helper.tsx', 'export default function Page() { return <main>Fixture</main>; }'],
  ['src/app/naming-fixture/page.tsx', 'export default function Page() { return <main>Fixture</main>; }'],
  ['lib/naming-fixture.ts', 'export function Page() { return 1; }'],
  ['app/naming-fixture/page.tsx', 'export default function OtherPage() { return <main>Fixture</main>; }'],
];
for (const [filePath, code] of rejectedPageNames) {
  test('Page exception rejects helpers and unrelated PascalCase: ' + filePath + ' ' + code, () => {
    return eslint.lintText(code, { filePath }).then(([result]) => {
      assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
      assert.ok(result.messages.some(item => item.severity === 2 && [
        '@typescript-eslint/naming-convention', 'zion-autonomous/page-component-name',
      ].includes(item.ruleId)), JSON.stringify(result.messages));
    });
  });
}

test('ServicePage exception admits only the default route component under app/services', () => {
  const code = 'export default function ServicePage() { return <main>Fixture</main>; }';
  const allowed = ['app/services/fixture/page.tsx', 'app/services/services/fixture/page.tsx'];
  const rejected = ['app/data/services/fixture/page.tsx', 'app/services/fixture/helper.tsx'];
  return Promise.all([
    ...allowed.map(filePath => eslint.lintText(code, { filePath }).then(([result]) => {
      assert.equal(result.errorCount, 0, JSON.stringify(result.messages));
      assert.equal(result.warningCount, 0, JSON.stringify(result.messages));
    })),
    ...rejected.map(filePath => eslint.lintText(code, { filePath }).then(([result]) => {
      assert.ok(result.messages.some(item => item.ruleId === '@typescript-eslint/naming-convention'));
    })),
  ]);
});

test('ServicePage still rejects naming, unsafe HTML and non-default helper names', () => {
  const filePath = 'app/services/fixture/page.tsx';
  const helper = 'export function ServicePage() { return <main>Helper</main>; } export default function Page() { return <ServicePage />; }';
  const untrusted = 'export default function ServicePage() { const bad_name: any = window; bad_name.innerHTML = "unsafe"; return <main>Fixture</main>; }';
  return eslint.lintText(helper, { filePath }).then(([helperResult]) => {
    assert.ok(helperResult.messages.some(item => item.ruleId === 'zion-autonomous/page-component-name'));
    return eslint.lintText(untrusted, { filePath });
  }).then(([result]) => {
    const ids = result.messages.map(item => item.ruleId);
    for (const id of ['@typescript-eslint/naming-convention', '@typescript-eslint/no-explicit-any', 'zion-autonomous/no-inner-html']) {
      assert.ok(ids.includes(id), JSON.stringify(result.messages));
    }
  });
});

test('Page exception retains variable, any and HTML-sink errors inside the component', () => {
  return eslint.lintText('export default function Page() { const bad_name: any = window; bad_name.innerHTML = "unsafe"; return <main>Fixture</main>; }', {
    filePath: 'app/naming-fixture/page.tsx',
  }).then(([result]) => {
    const ids = result.messages.map(item => item.ruleId);
    for (const id of ['@typescript-eslint/naming-convention', '@typescript-eslint/no-explicit-any', 'zion-autonomous/no-inner-html']) {
      assert.ok(ids.includes(id), JSON.stringify(result.messages));
    }
  });
});

test('Page exception retains invalid JSX parsing errors', () => {
  return eslint.lintText('export default function Page() { return <main>; }', {
    filePath: 'app/naming-fixture/page.tsx',
  }).then(([result]) => assert.ok(result.fatalErrorCount > 0));
});

test('Page exception leaves quoted-property naming diagnostics visible', () => {
  return eslint.lintText('export default function Page() { const labels = { "pt-BR": "Fixture" }; return <main>{labels["pt-BR"]}</main>; }', {
    filePath: 'app/naming-fixture/page.tsx',
  }).then(([result]) => {
    assert.ok(result.messages.some(item => item.ruleId === '@typescript-eslint/naming-convention'
      && item.message.includes('pt-BR')), JSON.stringify(result.messages));
  });
});

test('JSON-LD keywords retain their spelling without exempting unrelated quoted properties', () => {
  const source = `export const metadata = {
    "@context": "https://schema.org",
    "@type": "Article",
    invalid: { "@typing": "Article", "pt-BR": "Português" },
  };`;
  return eslint.lintText(source, { filePath: 'app/blog/lint-fixture/page.tsx' }).then(([result]) => {
    const diagnostics = result.messages.filter((item) => item.ruleId === '@typescript-eslint/naming-convention');
    assert.equal(diagnostics.length, 2, JSON.stringify(result.messages));
    assert.ok(diagnostics.some((item) => item.message.includes('@typing')));
    assert.ok(diagnostics.some((item) => item.message.includes('pt-BR')));
  });
});

test('unused imports and variables remain visible warnings for the workflow zero-warning gate', () => {
  return eslint.lintText('import { readFile, writeFile as _writeFile } from "node:fs"; const unused = true; const _unused = true; export const ready = true;', {
    filePath: 'app/lint-fixture.ts',
  }).then(([result]) => {
    const warnings = result.messages.filter((item) => item.ruleId === '@typescript-eslint/no-unused-vars');
    assert.equal(warnings.length, 4);
    assert.ok(warnings.every((item) => item.severity === 1));
  });
});

test('production config reports actual sink, promise and any errors instead of an invalid-config exception', () => {
  return eslint.lintText('export async function load(element: HTMLElement, value: any) { element.innerHTML = value; await fetch("/api"); }', {
    filePath: 'app/lint-fixture.ts',
  }).then(([result]) => {
    const ids = result.messages.map((item) => item.ruleId);
    assert.ok(ids.includes('zion-autonomous/no-inner-html'));
    assert.ok(ids.includes('zion-autonomous/require-async-try-catch'));
    assert.ok(ids.includes('@typescript-eslint/no-explicit-any'));
    assert.equal(result.fatalErrorCount, 0);
  });
});

test('existing TypeScript test exception is retained', () => {
  return eslint.calculateConfigForFile(path.join(root, 'app/lint-fixture.test.ts')).then((config) => {
    assert.equal(config.rules['@typescript-eslint/no-explicit-any'][0], 0);
    assert.equal(config.rules['no-console'][0], 0);
    assert.equal(config.rules['zion-autonomous/no-inner-html'][0], 2);
  });
});

test('legacy dotfile ignores preserve application and active configuration coverage', () => {
  const cases = [
    ['.tmp-read-check.cjs', true],
    ['nested/.scope-fixture.ts', true],
    ['.scope-fixtures/source.js', true],
    ['nested/.scope-fixtures/source.ts', true],
    ['.scope-fixtures/.eslintrc.cjs', true],
    ['.eslintrc.cjs', false],
    ['nested/.eslintrc.cjs', false],
    ['.eslintrc-autonomous.cjs', false],
    ['app/scope-fixture.tsx', false],
    ['_next/static/chunks/scope-fixture.js', true],
    ['go/pkg/mod/example/tool.js', true],
    ['go/src/example/tool.js', false],
    ['public/_next/static/chunks/scope-fixture.js', false],
    ['automation/.eslintrc.cjs', true],
    ['eslint-rules/.eslintrc.cjs', true],
    ['.next/.eslintrc.cjs', true],
  ];
  return Promise.all(cases.map(([fileName, expected]) => {
    return eslint.isPathIgnored(path.join(root, fileName)).then((ignored) => {
      assert.equal(ignored, expected, fileName);
    });
  }));
});

// Keep fixed ESLint API keys documented locally while source naming checks stay enabled.
test('new lint configuration and regression suite obey their own enabled policy', () => {
  return eslint.lintFiles([
    '.eslintrc-autonomous.cjs',
    'tests/ci/test_autonomous_eslint.cjs',
  ]).then((results) => {
    assert.equal(results.length, 2);
    for (const result of results) {
      assert.equal(result.errorCount, 0, JSON.stringify(result.messages));
      assert.equal(result.warningCount, 0, JSON.stringify(result.messages));
    }
  });
});


const { writeSummary } = require('../../scripts/ci/autonomous-eslint-summary.cjs');

function summaryFrom(status, report, settings = {}) {
  const env = {
    GITHUB_EVENT_NAME: 'pull_request',
    ESLINT_CHECKED_SHA: 'eb434a3734753f89c1b790f833d79ce155d47459',
    ESLINT_EXIT_CODE: status,
    GITHUB_STEP_SUMMARY: '/fixture/summary',
    ...settings,
  };
  let reads = 0;
  let output = '';
  writeSummary(env, {
    readFileSync(filename, encoding) {
      assert.equal(filename, '/tmp/eslint-report.json');
      assert.equal(encoding, 'utf8');
      reads++;
      if (report === undefined) {
        throw new Error('DO_NOT_DISCLOSE error happened');
      }
      return report;
    },
    appendFileSync(filename, contents, encoding) {
      assert.equal(filename, '/fixture/summary');
      assert.equal(encoding, 'utf8');
      output += contents;
    },
  });
  return { output, reads };
}

test('autonomous lint summarizes a clean run, including the actual checkout SHA', () => {
  const { output, reads } = summaryFrom('0', '[{"messages":[]}]');
  assert.equal(reads, 1);
  assert.match(output, /Trigger: pull_request/);
  assert.match(output, /Checked commit: eb434a3734753f89c1b790f833d79ce155d47459/);
  assert.match(output, /Lint exit: 0 \(command passed\)/);
  assert.match(output, /Files checked: 1\n- Files with diagnostics: 0/);
  assert.match(output, /Errors: 0 \(including 0 fatal\)\n- Warnings: 0/);
});

test('autonomous lint reports counts for findings on push and schedule without report text', () => {
  const report = JSON.stringify([
    { filePath: '@DO_NOT_DISCLOSE/file.ts', source: 'DO_NOT_DISCLOSE', messages: [
      { severity: 2, message: 'DO_NOT_DISCLOSE', ruleId: 'DO_NOT_DISCLOSE', fatal: true },
      { severity: 1, message: 'DO_NOT_DISCLOSE', ruleId: 'DO_NOT_DISCLOSE' },
    ] },
    { messages: [] },
  ]);
  for (const event of ['push', 'schedule', 'workflow_dispatch']) {
    const { output, reads } = summaryFrom('1', report, { GITHUB_EVENT_NAME: event });
    assert.equal(reads, 1);
    assert.ok(output.includes('Trigger: ' + event));
    assert.match(output, /Lint exit: 1 \(diagnostics reported\)/);
    assert.match(output, /Files checked: 2\n- Files with diagnostics: 1/);
    assert.match(output, /Errors: 1 \(including 1 fatal\)\n- Warnings: 1/);
    assert.doesNotMatch(output, /DO_NOT_DISCLOSE/);
  }
});

test('autonomous lint distinguishes execution failure and missing or unexpected status', () => {
  const { output, reads } = summaryFrom('2');
  assert.match(output, /did not complete normally \(exit 2\)/);
  assert.equal(reads, 0);
  assert.match(summaryFrom(undefined).output, /did not return a status/);
  const malformed = summaryFrom('DO_NOT_DISCLOSE', undefined, {
    GITHUB_EVENT_NAME: '@DO_NOT_DISCLOSE',
    ESLINT_CHECKED_SHA: 'eb434a3734753f89c1b790f833d79ce155d47459\n',
  });
  assert.equal(malformed.reads, 0);
  assert.match(malformed.output, /unexpected status/);
  assert.match(malformed.output, /Trigger: unknown\n- Checked commit: unavailable/);
  assert.doesNotMatch(malformed.output, /DO_NOT_DISCLOSE|Files checked|Errors:/);
});

test('autonomous lint never prints unverified counts for absent or inconsistent reports', () => {
  for (const [status, report] of [
    ['1', undefined],
    ['1', 'DO_NOT_DISCLOSE'],
    ['1', '[{"messages":[]}]'],
    ['1', '[{"messages":[{"message":"DO_NOT_DISCLOSE"}]}]'],
    ['0', '[{"messages":[{"severity":1}]}]'],
    ['0', '[]'],
  ]) {
    const { output } = summaryFrom(status, report);
    assert.match(output, /Report unavailable, invalid, or inconsistent/);
    assert.doesNotMatch(output, /DO_NOT_DISCLOSE|Files checked|Errors:/);
  }
});

test('autonomous lint summary is a no-op without a GitHub runner summary path', () => {
  assert.deepEqual(summaryFrom('0', undefined, { GITHUB_STEP_SUMMARY: '' }), { output: '', reads: 0 });
});

test('autonomous lint reports warning-only failures without implying any errors', () => {
  const { output } = summaryFrom('1', '[{"messages":[{"severity":1}]}]');
  assert.match(output, /Warning limit: 0 \(unchanged\)/);
  assert.match(output, /Errors: 0 \(including 0 fatal\)\n- Warnings: 1/);
});
