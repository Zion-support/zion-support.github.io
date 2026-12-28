#!/usr/bin/env node
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Advisory only. A report is not proof that strict ESLint passed.
function validateReport(input) {
  if (!input || typeof input !== 'object' ||
      !/^[a-f0-9]{40}$/.test(input.commit ?? '') ||
      !/^[a-f0-9]{64}$/.test(input.toolchain ?? '') ||
      ![0, 1].includes(input.exitCode) ||
      !Array.isArray(input.files) || input.files.length === 0 ||
      input.files.length !== input.expectedFileCount) {
    throw new Error('Missing or invalid lint evidence');
  }
}

function readDiagnostics(input) {
  validateReport(input);
  const paths = new Set();
  const counts = new Map();
  let issueCount = 0;
  for (const file of input.files) {
    const { filePath, messages } = file ?? {};
    if (typeof filePath !== 'string' || filePath.length === 0 ||
        /[:\\\u0000-\u001f\u007f]/.test(filePath) ||
        filePath.split('/').some(part => !part || part === '.' || part === '..') ||
        paths.has(filePath) || !Array.isArray(messages)) {
      throw new Error('Invalid or duplicate repository-relative lint path');
    }
    paths.add(filePath);
    for (const m of messages) {
      if (!m || m.fatal || ![1, 2].includes(m.severity) ||
          typeof m.ruleId !== 'string' || !m.ruleId ||
          typeof m.message !== 'string' || !m.message) {
        throw new Error('Incomplete or fatal lint diagnostic');
      }
      const key = JSON.stringify([filePath, m.ruleId, m.severity, m.message]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      issueCount++;
    }
  }
  if ((input.exitCode === 0) !== (issueCount === 0)) {
    throw new Error('Exit code and zero-warning diagnostics disagree');
  }
  return { paths, counts, issueCount };
}

export function compare(base, head, expectedBase, expectedHead) {
  if (!base || !head || base.commit !== expectedBase || head.commit !== expectedHead ||
      expectedBase === expectedHead || base.toolchain !== head.toolchain) {
    throw new Error('Commit or toolchain mismatch');
  }
  const before = readDiagnostics(base);
  const after = readDiagnostics(head);
  const grouped = new Map();
  for (const key of new Set([...before.counts.keys(), ...after.counts.keys()])) {
    const delta = (after.counts.get(key) ?? 0) - (before.counts.get(key) ?? 0);
    if (delta === 0) {
      continue;
    }
    const [path, rule, severity] = JSON.parse(key);
    const groupKey = JSON.stringify([path, rule, severity]);
    const group = grouped.get(groupKey) ?? { path, rule, severity, added: 0, removed: 0 };
    group.added += Math.max(delta, 0);
    group.removed += Math.max(-delta, 0);
    grouped.set(groupKey, group);
  }
  const groups = [...grouped].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, x]) => x);
  return { advisory: true, base: expectedBase, head: expectedHead,
    strictHeadClean: head.exitCode === 0, baseDiagnostics: before.issueCount,
    headDiagnostics: after.issueCount, added: groups.reduce((n, g) => n + g.added, 0),
    removed: groups.reduce((n, g) => n + g.removed, 0),
    addedFiles: [...after.paths].filter(path => !before.paths.has(path)).sort(),
    removedFiles: [...before.paths].filter(path => !after.paths.has(path)).sort(), groups };
}

function readReport(path) {
  const text = readFileSync(path, 'utf8');
  try {
    return JSON.parse(text);
  } catch {
    // Native parser errors can quote the offending source text.
    throw new Error('Invalid JSON in lint evidence');
  }
}

function isDirectInvocation(path) {
  if (!path || path === '-') {
    return false;
  }
  try {
    return realpathSync(path) === fileURLToPath(import.meta.url);
  } catch {
    // Loading this module from an embedded caller must not run the CLI.
    return false;
  }
}

if (isDirectInvocation(process.argv[1])) {
  try {
    if (process.argv.length !== 6) {
      throw new Error('Usage: node scripts/eslint-delta.mjs BASE.json HEAD.json BASE_SHA HEAD_SHA');
    }
    const [, , basePath, headPath, baseSha, headSha] = process.argv;
    const result = compare(readReport(basePath), readReport(headPath), baseSha, headSha);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } catch (error) {
    process.stderr.write('ESLint delta unavailable: ' + error.message + '\n');
    process.exitCode = 2;
  }
}
