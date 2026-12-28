import next from '@next/eslint-plugin-next';
import ts from '@typescript-eslint/eslint-plugin';
import parser from '@typescript-eslint/parser';
import globals from 'globals';

const source = ['**/*.{js,mjs,cjs,jsx,ts,tsx,mts,cts}'];
const functionTypes = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

const autonomous = {
  rules: {
    'no-inner-html': {
      meta: { schema: [], messages: { write: 'Avoid writing to innerHTML. Prefer safe DOM APIs.' } },
      create(context) {
        return {
          'AssignmentExpression, UpdateExpression'(node) {
            const target = node.left ?? node.argument;
            if (target.type !== 'MemberExpression') return;
            const key = target.computed ? target.property.value : target.property.name;
            if (key === 'innerHTML') context.report({ node: target, messageId: 'write' });
          },
        };
      },
    },
    'require-async-try-catch': {
      meta: { schema: [], messages: { unhandled: 'Handle awaited rejection with a catch handler or an enclosing try/catch.' } },
      create(context) {
        return {
          AwaitExpression(node) {
            const value = node.argument;
            if (value.type === 'CallExpression' && value.arguments.length > 0 &&
                value.callee.type === 'MemberExpression' && !value.callee.computed &&
                value.callee.property.name === 'catch') return;
            for (let child = node, parent = child.parent; parent; child = parent, parent = parent.parent) {
              if (functionTypes.has(parent.type)) break;
              if (parent.type === 'TryStatement' && parent.handler && child === parent.block) return;
            }
            context.report({ node, messageId: 'unhandled' });
          },
        };
      },
    },
  },
};

function namingConvention(functionFormats = ['camelCase'], propertyExceptions = []) {
  return [
    'error',
    { selector: 'variable', format: ['camelCase', 'UPPER_CASE'], leadingUnderscore: 'allow' },
    { selector: 'function', format: functionFormats },
    { selector: 'parameter', format: ['camelCase'] },
    ...propertyExceptions,
    { selector: 'property', format: ['camelCase', 'snake_case', 'UPPER_CASE'] },
    { selector: 'memberLike', format: ['camelCase'] },
    { selector: 'typeLike', format: ['PascalCase'] },
  ];
}

// JSON-LD uses literal @type and @context keys; leave other names checked.
const blogJsonLdKeys = [{
  selector: 'objectLiteralProperty',
  filter: { regex: '^@(?:type|context)(?![\\s\\S])', match: true },
  format: null,
}];

export default [
  { ignores: [
    '**/node_modules/**', '.next/**', 'out/**', 'dist/**', 'build/**', 'coverage/**',
    '_next/static/**', // Generated Next.js assets copied to the publication root.
    '.hermes/**', 'automation/reports/**', '**/*.config.js', '**/*.config.cjs',
    'scripts/automation/**', 'automation/**/*.cjs', 'eslint-rules/**',
  ] },
  ...ts.configs['flat/recommended'].map(config => ({ ...config, files: config.files ?? source })),
  { ...next.configs['core-web-vitals'], files: source },
  {
    files: source,
    languageOptions: {
      parser,
      ecmaVersion: 2022,
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { autonomous },
    rules: {
      'no-eval': 'error',
      'no-new-func': 'error',
      'autonomous/no-inner-html': 'error',
      'autonomous/require-async-try-catch': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-explicit-any': ['error', { fixToUnknown: false, ignoreRestArgs: false }],
      'require-await': 'warn',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
      camelcase: ['error', { properties: 'always' }],
      '@typescript-eslint/naming-convention': namingConvention(),
      complexity: ['warn', 20],
      curly: ['error', 'all'],
      'no-magic-numbers': ['warn', { ignore: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 24, 48, 60, 100, 1024, 86400], ignoreArrayIndexes: true }],
    },
  },
  {
    files: ['**/*.{jsx,tsx}'],
    // React and Next.js use PascalCase for component functions.
    rules: {
      '@typescript-eslint/naming-convention': namingConvention(['camelCase', 'PascalCase']),
    },
  },
  {
    files: ['app/blog/**/*.{js,mjs,cjs,ts,mts,cts}'],
    rules: {
      '@typescript-eslint/naming-convention': namingConvention(['camelCase'], blogJsonLdKeys),
    },
  },
  {
    files: ['app/blog/**/*.{jsx,tsx}'],
    rules: {
      '@typescript-eslint/naming-convention': namingConvention(['camelCase', 'PascalCase'], blogJsonLdKeys),
    },
  },
  {
    files: ['test/**/*.ts', '**/*.test.ts', '**/*.spec.ts'],
    rules: { 'no-console': 'off', '@typescript-eslint/no-explicit-any': 'off' },
  },
];
