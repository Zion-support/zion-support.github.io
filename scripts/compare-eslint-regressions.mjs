import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';

const STATUS = { clean: 0, regression: 1, inconclusive: 2 };
const previewLimit = 30;

function absolutePath(value) {
  if (typeof value !== 'string' || !value || value.includes('\0')) {
    throw new Error('Invalid report path');
  }
  const candidate = value.replace(/\\/g, '/').replace(/^[A-Z]:/, (drive) => drive.toLowerCase());
  if (!candidate.startsWith('/') && !/^[a-z]:\//.test(candidate)) {
    throw new Error('Report paths and checkout roots must be absolute');
  }
  return posix.normalize(candidate);
}

function checkoutPath(value, root) {
  const fullPath = absolutePath(value);
  const prefix = root.endsWith('/') ? root : root + '/';
  if (!fullPath.startsWith(prefix) || fullPath === prefix) {
    throw new Error('Report file is not under its checkout root');
  }
  return fullPath.slice(prefix.length);
}

function collect(rows, rawRoot) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Expected a nonempty ESLint JSON formatter report');
  }
  const root = absolutePath(rawRoot);
  const files = new Set();
  const diagnostics = new Map();
  const totals = { files: rows.length, errors: 0, warnings: 0 };
  for (const row of rows) {
    if (!row || !Array.isArray(row.messages)) {
      throw new Error('Malformed ESLint file result');
    }
    const path = checkoutPath(row.filePath, root);
    if (files.has(path)) {
      throw new Error('Duplicate ESLint file result');
    }
    files.add(path);
    for (const entry of row.messages) {
      if (!entry || entry.fatal || typeof entry.ruleId !== 'string' || !entry.ruleId ||
          typeof entry.message !== 'string' || !entry.message || ![1, 2].includes(entry.severity)) {
        throw new Error('Fatal or malformed ESLint diagnostic');
      }
      const info = { path, rule: entry.ruleId, severity: entry.severity, message: entry.message };
      const key = JSON.stringify(info);
      const previous = diagnostics.get(key);
      diagnostics.set(key, { info, count: (previous?.count ?? 0) + 1 });
      if (entry.severity === 2) {
        totals.errors += 1;
      } else {
        totals.warnings += 1;
      }
    }
    if (row.fatalErrorCount != null && row.fatalErrorCount !== 0) {
      throw new Error('ESLint reported fatal errors');
    }
  }
  return { diagnostics, totals };
}

function delta(before, after) {
  let count = 0;
  const preview = [];
  for (const key of [...after.keys()].sort()) {
    const entry = after.get(key);
    const added = entry.count - (before.get(key)?.count ?? 0);
    if (added > 0) {
      count += added;
      if (preview.length < previewLimit) {
        preview.push({ ...entry.info, count: added });
      }
    }
  }
  return { count, preview };
}

export function compareReports(baseRows, headRows, options) {
  const base = collect(baseRows, options.baseRoot);
  const head = collect(headRows, options.headRoot);
  const added = delta(base.diagnostics, head.diagnostics);
  const removed = delta(head.diagnostics, base.diagnostics);
  return {
    status: added.count > 0 ? 'regression' : 'no-regression',
    base: base.totals,
    head: head.totals,
    added,
    removed,
  };
}

function run(args) {
  try {
    if (args.length !== 4) {
      throw new Error('Usage: node scripts/compare-eslint-regressions.mjs BASE_JSON HEAD_JSON BASE_CHECKOUT_ROOT HEAD_CHECKOUT_ROOT');
    }
    const [baseFile, headFile, baseRoot, headRoot] = args;
    const baseRows = JSON.parse(readFileSync(baseFile, 'utf8'));
    const headRows = JSON.parse(readFileSync(headFile, 'utf8'));
    const result = compareReports(baseRows, headRows, { baseRoot, headRoot });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    return result.added.count > 0 ? STATUS.regression : STATUS.clean;
  } catch {
    // Do not expose file paths, report content, or parser exceptions on failure.
    process.stderr.write('Inconclusive: supply two valid, complete ESLint JSON reports and their absolute checkout roots.\n');
    return STATUS.inconclusive;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = run(process.argv.slice(2));
}
