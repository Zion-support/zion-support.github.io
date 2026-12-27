"use strict";

const fs = require('node:fs');
const path = require('node:path');

const EXIT_INVALID_INPUT = 1;
const EXIT_UNRESOLVED = 2;
const repo = process.cwd();
const packagePath = path.join(repo, 'package.json');
const interpreterPattern = /(?:^|[\s;&|])(node|bash)(?=[\s;&|]|$)/;
const directPattern = /^\s*(node|bash)(?=[ \t]|$)/;
const shellSyntaxPattern = /[;&|<>`\r\n]|\$\(/;

function isWithinRepo(target) {
  const relative = path.relative(fs.realpathSync(repo), target);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function inspectTarget(interpreter, target) {
  const absolute = path.resolve(repo, target);
  if (!isWithinRepo(absolute)) {
    return { unverified: 'target is outside the repository' };
  }
  try {
    const stats = fs.statSync(absolute);
    if (!stats.isFile()) {
      return { reason: `${interpreter} target is not a file` };
    }
    if (!isWithinRepo(fs.realpathSync(absolute))) {
      return { unverified: 'target resolves outside the repository' };
    }
    return {};
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return { reason: `${interpreter} script not found` };
    }
    return { unverified: `target could not be inspected: ${error.message}` };
  }
}

function inspectCommand(command) {
  if (typeof command !== 'string') {
    return { unverified: 'script command must be a string' };
  }
  if (!directPattern.test(command)) {
    return interpreterPattern.test(command)
      ? { unverified: 'indirect interpreter invocation requires manual review' }
      : { skipped: true };
  }
  // This is a reference audit, not a shell evaluator. Never execute commands.
  if (shellSyntaxPattern.test(command)) {
    return { unverified: 'compound or dynamic shell command requires manual review' };
  }
  const invocation = command.trim().match(/^(node|bash)(?:[ \t]+--)?[ \t]+(?:"([^"$`\\]+)"|'([^'\\]+)'|([^ \t"'\\$]+))(?:[ \t]+.*)?$/);
  if (!invocation) {
    return { unverified: 'a literal script path is required' };
  }
  const [, interpreter, doubleQuoted, singleQuoted, unquoted] = invocation;
  const target = doubleQuoted || singleQuoted || unquoted;
  if (target.startsWith('-')) {
    return { unverified: 'interpreter options require manual review' };
  }
  if (unquoted && (/[*?\[\]{}]/.test(unquoted) || unquoted.startsWith('~'))) {
    return { unverified: 'shell-expanded script paths require manual review' };
  }
  return { target, ...inspectTarget(interpreter, target) };
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
    throw new Error('package.json must contain an object');
  }
  const scripts = pkg.scripts === undefined ? {} : pkg.scripts;
  if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts)) {
    throw new Error('package.json scripts must be an object');
  }

  const remaining = [];
  const unverified = [];
  const skipped = [];
  let checkedReferences = 0;
  for (const [script, command] of Object.entries(scripts)) {
    const result = inspectCommand(command);
    if (result.skipped) {
      skipped.push(script);
    } else if (result.unverified) {
      unverified.push({ script, reason: result.unverified, ...(result.target ? { target: result.target } : {}) });
    } else {
      checkedReferences++;
      if (result.reason) {
        remaining.push({ script, reason: result.reason, target: result.target });
      }
    }
  }

  const unresolved = remaining.length > 0 || unverified.length > 0;
  const state = {
    checkedAt: new Date().toISOString(),
    scope: 'Literal file references in direct node/bash commands; other executables are listed as skipped.',
    checkedReferences,
    mismatchesFound: remaining.length,
    repaired: 0,
    remaining,
    unverified,
    skipped,
    changes: [],
    next: unresolved ? 'manual follow-up required; package.json unchanged' : 'checked references exist; package.json unchanged',
  };
  process.stdout.write(`${JSON.stringify(state, null, 2)}\n`);
  process.exitCode = unresolved ? EXIT_UNRESOLVED : 0;
}

try {
  main();
} catch (error) {
  console.error(`scripts:dedupe could not audit package.json: ${error.message}`);
  process.exitCode = EXIT_INVALID_INPUT;
}
