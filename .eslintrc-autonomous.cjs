'use strict';

/**
 * Flat configuration for the existing Custom ESLint workflow (-c path).
 * The filename stays stable; ESLint 10 requires a flat array even for .cjs.
 * All enabled checks are syntax based, so a TypeScript project is unnecessary.
 * This avoids constructing the entire generated project merely to lint a file.
 */
const typescript = require('@typescript-eslint/eslint-plugin');
const typescriptParser = require('@typescript-eslint/parser');
const nextPlugin = require('@next/eslint-plugin-next');
const globals = require('globals');
const autonomous = require('./eslint-rules/autonomous.cjs');
const complexityLimit = 20;
const namingConventions = [
  { selector: 'variable', format: ['camelCase', 'UPPER_CASE'], leadingUnderscore: 'allow' },
  { selector: 'function', format: ['camelCase'] },
  { selector: 'parameter', format: ['camelCase'] },
  // JSON-LD keywords must retain their spelling in serialized objects.
  {
    selector: 'objectLiteralProperty',
    modifiers: ['requiresQuotes'],
    filter: { regex: '^@(context|type)$', match: true },
    format: null,
  },
  { selector: 'property', format: ['camelCase', 'snake_case', 'UPPER_CASE'] },
  { selector: 'memberLike', format: ['camelCase'] },
  { selector: 'typeLike', format: ['PascalCase'] },
];

module.exports = [
  {
    ignores: [
      // Preserve legacy dotfile ignores before the explicit project exclusions.
      '**/.*', '!**/.eslintrc.*',
      // Keep this active custom configuration covered by its self-lint regression.
      '!.eslintrc-autonomous.cjs',
      '**/node_modules/**', '**/.next/**', '**/out/**', '**/dist/**', '**/build/**',
      '**/coverage/**', '**/.hermes/**', 'automation/reports/**',
      // The committed Next.js export and Go module cache contain generated or third-party code.
      '_next/static/chunks/**', 'go/pkg/mod/**',
      '**/*.config.js', '**/*.config.cjs', 'scripts/automation/**',
      'automation/**/*.cjs', 'eslint-rules/**',
    ],
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, ...globals.es2022 },
    },
    plugins: {
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@typescript-eslint': typescript,
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@next/next': nextPlugin,
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'zion-autonomous': autonomous,
    },
    settings: { next: { rootDir: __dirname } },
    rules: {
      ...typescript.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      // Preserve the established eslint.config.mjs policy for this static site.
      // The upstream route rule also throws on literal '(' in generated slugs.
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@next/next/no-html-link-for-pages': 'off',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'no-eval': 'error',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'no-new-func': 'error',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'zion-autonomous/no-inner-html': 'error',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'zion-autonomous/require-async-try-catch': 'error',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@typescript-eslint/no-explicit-any': ['error', { fixToUnknown: false, ignoreRestArgs: false }],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'require-await': 'warn',
      // This maintained TS rule reports both unused imports and variables.
      // No undeclared unused-imports dependency or duplicate diagnostics.
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'no-unused-vars': 'off',
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@typescript-eslint/no-unused-vars': ['warn', {
        vars: 'all', args: 'after-used', argsIgnorePattern: '^_',
      }],
      camelcase: ['error', { properties: 'always' }],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      '@typescript-eslint/naming-convention': ['error', ...namingConventions],
      complexity: ['warn', complexityLimit],
      curly: ['error', 'all'],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
      'no-magic-numbers': ['warn', {
        ignoreArrayIndexes: true,
        ignore: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 24, 48, 60, 100, 1024, 86400],
      }],
    },
  },
  {
    files: ['eslint.config.mjs'],
    rules: {
      // ESLint requires these exact plugin IDs and rule names in its flat config.
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint rule IDs are fixed API keys.
      '@typescript-eslint/naming-convention': ['error', ...namingConventions, {
        selector: 'objectLiteralProperty',
        modifiers: ['requiresQuotes'],
        filter: {
          regex: '^(?:' + [
            '@next/next',
            '@next/next/no-html-link-for-pages',
            '@next/next/no-img-element',
            '@next/next/no-page-custom-font',
            '@typescript-eslint',
            '@typescript-eslint/no-empty-object-type',
            '@typescript-eslint/no-explicit-any',
            '@typescript-eslint/no-unused-vars',
            '@typescript-eslint/triple-slash-reference',
            'no-undef',
            'no-unused-vars',
            'no-useless-assignment',
          ].join('|') + ')$',
          match: true,
        },
        format: null,
      }],
    },
  },
  {
    files: ['app/**/page.tsx'],
    rules: {
      // React/Next route components use PascalCase. The paired AST guard below
      // reserves this exact name for the default export, never a Page helper.
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint rule IDs are fixed API keys.
      '@typescript-eslint/naming-convention': ['error', ...namingConventions, {
        selector: 'function', modifiers: ['exported'],
        filter: { regex: '^Page$', match: true }, format: ['PascalCase'],
      }],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint rule IDs are fixed API keys.
      'zion-autonomous/page-component-name': 'error',
    },
  },
  {
    files: ['app/services/**/page.tsx'],
    rules: {
      // Approved component names still require a module-level default export.
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint rule IDs are fixed API keys.
      '@typescript-eslint/naming-convention': ['error', ...namingConventions, {
        selector: 'function', modifiers: ['exported'],
        filter: { regex: '^(?:Page|ServicePage)$', match: true }, format: ['PascalCase'],
      }],
      // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint rule IDs are fixed API keys.
      'zion-autonomous/page-component-name': ['error', 'service-route'],
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['test/**/*.ts', '**/*.test.ts', '**/*.spec.ts'],
    // eslint-disable-next-line @typescript-eslint/naming-convention -- ESLint plugin and rule IDs are fixed API keys.
    rules: { 'no-console': 'off', '@typescript-eslint/no-explicit-any': 'off' },
  },
];
