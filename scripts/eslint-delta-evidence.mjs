#!/usr/bin/env node
// Offline advisory. Expected metadata must be independently collected by the caller.
// This verifies data-to-metadata consistency, not the authenticity of the metadata.
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compare } from './eslint-delta.mjs';

const sha = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
const id = /^[1-9][0-9]*$/;
const repo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const maxReportSize = 256 * 1024 * 1024;
const isString = (value, pattern) => typeof value === 'string' && pattern.test(value);

class EvidenceError extends Error {}
function requireEvidence(condition, reason) {
  if (!condition) {
    throw new EvidenceError(reason);
  }
}
function keys(value, names) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}
function parse(bytes) {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new EvidenceError('malformed JSON or UTF-8 evidence');
  }
}
function validateManifest(m) {
  requireEvidence(keys(m, ['version', 'repository', 'workflowId', 'base', 'head']),
    'invalid trusted manifest layout');
  requireEvidence(m.version === 1 && isString(m.repository, repo) && isString(m.workflowId, id),
    'invalid trusted manifest version, repository or workflow');
  for (const snapshot of [m.base, m.head]) {
    requireEvidence(keys(snapshot, ['runId', 'attempt', 'artifactId', 'event', 'headSha', 'checkoutSha',
      'checkoutParents', 'reportSha256', 'checkoutRoot', 'toolchainSha256', 'expectedFileCount', 'exitCode']),
    'invalid trusted snapshot layout');
    requireEvidence(isString(snapshot.runId, id) && isString(snapshot.artifactId, id) &&
      Number.isSafeInteger(snapshot.attempt) && snapshot.attempt > 0 &&
      isString(snapshot.headSha, sha) && isString(snapshot.checkoutSha, sha) &&
      Array.isArray(snapshot.checkoutParents) && snapshot.checkoutParents.every(item => isString(item, sha)) &&
      isString(snapshot.reportSha256, digest) && isString(snapshot.toolchainSha256, digest) &&
      Number.isSafeInteger(snapshot.expectedFileCount) && snapshot.expectedFileCount > 0 &&
      [0, 1].includes(snapshot.exitCode) && isString(snapshot.checkoutRoot, /^\/(?:[A-Za-z0-9_.-]+\/)+$/) &&
      !snapshot.checkoutRoot.split('/').some(part => part === '.' || part === '..'),
    'invalid trusted snapshot fields');
  }
  const { base, head } = m;
  requireEvidence(base.event === 'push' && base.checkoutSha === base.headSha &&
    base.checkoutParents.length === 0 && head.event === 'pull_request' &&
    head.checkoutSha !== head.headSha && head.checkoutSha !== base.checkoutSha &&
    head.headSha !== base.checkoutSha && head.checkoutParents.length === 2 &&
    head.checkoutParents[0] === base.checkoutSha && head.checkoutParents[1] === head.headSha &&
    base.artifactId !== head.artifactId && base.runId !== head.runId &&
    base.toolchainSha256 === head.toolchainSha256,
  'incompatible exact-base checkout or toolchain evidence');
}
function snapshot(bytes, metadata) {
  requireEvidence(bytes instanceof Uint8Array && bytes.length > 0 && bytes.length <= maxReportSize,
    'missing or oversized raw report');
  requireEvidence(createHash('sha256').update(bytes).digest('hex') === metadata.reportSha256,
    'report digest mismatch');
  const files = parse(bytes);
  requireEvidence(Array.isArray(files) && files.length === metadata.expectedFileCount,
    'invalid or incomplete report coverage');
  const normalized = files.map(file => {
    requireEvidence(typeof file?.filePath === 'string' && file.filePath.startsWith(metadata.checkoutRoot) &&
      Array.isArray(file.messages) && Number.isSafeInteger(file.errorCount) &&
      Number.isSafeInteger(file.warningCount) && file.fatalErrorCount === 0,
    'invalid report entry or checkout path');
    requireEvidence(file.errorCount === file.messages.filter(message => message?.severity === 2).length &&
      file.warningCount === file.messages.filter(message => message?.severity === 1).length,
    'report diagnostic counters disagree');
    return { filePath: file.filePath.slice(metadata.checkoutRoot.length), messages: file.messages };
  });
  return { commit: metadata.checkoutSha, expectedFileCount: metadata.expectedFileCount,
    exitCode: metadata.exitCode, files: normalized, toolchain: metadata.toolchainSha256 };
}
export function compareTrustedReports(manifest, baseReport, headReport) {
  validateManifest(manifest);
  const before = snapshot(baseReport, manifest.base);
  const after = snapshot(headReport, manifest.head);
  let result;
  try {
    result = compare(before, after, manifest.base.checkoutSha, manifest.head.checkoutSha);
  } catch {
    throw new EvidenceError('comparator rejected report schema or strict-exit evidence');
  }
  const { addedFiles, removedFiles, groups, ...summary } = result;
  // Do not print file paths, rule names, diagnostic messages, or source content.
  return { ...summary, comparisonAvailable: true, checkedAgainst: 'caller-supplied trusted manifest',
    repository: manifest.repository, workflowId: manifest.workflowId,
    prHead: manifest.head.headSha, baseArtifact: manifest.base.artifactId,
    headArtifact: manifest.head.artifactId, addedFiles: addedFiles.length, removedFiles: removedFiles.length };
}
function direct(path) {
  try {
    return !!path && realpathSync(path) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}
if (direct(process.argv[1])) {
  try {
    requireEvidence(process.argv.length === 5,
      'usage: eslint-delta-evidence.mjs TRUSTED_MANIFEST.json BASE_REPORT.json HEAD_REPORT.json');
    const [, , manifestPath, basePath, headPath] = process.argv;
    const result = compareTrustedReports(parse(readFileSync(manifestPath)), readFileSync(basePath), readFileSync(headPath));
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } catch (error) {
    const reason = error instanceof EvidenceError ? error.message : 'missing or unreadable input';
    process.stdout.write(JSON.stringify({ advisory: true, comparisonAvailable: false, reason }) + '\n');
    process.exitCode = 2;
  }
}
