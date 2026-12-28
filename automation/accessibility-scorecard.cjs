#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_ROUTES = ['/', '/about/', '/services/', '/solutions/', '/contact/', '/blog/', '/pricing/'];
// The source runs weekly on Tuesdays; 8 days allows its ordinary completion window.
// A newer failed/incomplete main run must never be replaced with an older success.
const MAX_AGE_MS = 8 * 24 * 60 * 60 * 1000;

function sameRoutes(value) {
  return Array.isArray(value) && value.length === EXPECTED_ROUTES.length &&
    value.every((route, index) => route === EXPECTED_ROUTES[index]);
}

function summarize(report, run, now = Date.now()) {
  if (!run || run.status !== 'completed' || run.conclusion !== 'success' ||
      run.head_branch !== 'main' || !['schedule', 'workflow_dispatch'].includes(run.event) ||
      !/^[a-f0-9]{40}$/.test(run.head_sha || '')) {
    throw new Error('Latest main audit did not complete successfully');
  }
  if (!report || report.schemaVersion !== 1 || report.source !== 'static-mirror-axe' ||
      report.baseUrl !== 'http://localhost:3000' || report.status !== 'complete' ||
      report.failureStage !== null || !sameRoutes(report.expectedRoutes) ||
      !Array.isArray(report.outcomes) || !sameRoutes(report.outcomes.map(row => row?.route))) {
    throw new Error('Unexpected or incomplete accessibility audit scope/schema');
  }
  if (report.provenance?.revision !== run.head_sha ||
      report.provenance?.runId !== String(run.id) ||
      report.provenance?.runAttempt !== String(run.run_attempt)) {
    throw new Error('Accessibility audit provenance mismatch');
  }
  const measured = Date.parse(report.measuredAt);
  const started = Date.parse(run.run_started_at);
  const finished = Date.parse(run.updated_at);
  if (![measured, started, finished, now].every(Number.isFinite) ||
      measured < started || measured > finished || finished > now || now - measured > MAX_AGE_MS) {
    throw new Error('Accessibility audit evidence is stale or outside its run interval');
  }
  if (report.outcomes.some(row => row.status !== 'complete' || !Number.isSafeInteger(row.violations) || row.violations < 0)) {
    throw new Error('Invalid or missing measured route outcome');
  }
  const totalViolations = report.outcomes.reduce((sum, row) => sum + row.violations, 0);
  if (!Number.isSafeInteger(totalViolations)) { throw new Error('Invalid violation count'); }
  return {
    schemaVersion: 1, source: report.source, measuredAt: report.measuredAt,
    provenance: report.provenance, routeCount: report.outcomes.length,
    totalViolations, routesWithViolations: report.outcomes.filter(row => row.violations > 0).length,
    outcomes: report.outcomes,
  };
}

function main() {
  const [reportPath, runPath, outputDir] = process.argv.slice(2);
  if (!reportPath || !runPath || !outputDir) { throw new Error('Expected report path, run metadata path, output directory'); }
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const run = JSON.parse(fs.readFileSync(runPath, 'utf8'));
  const summary = summarize(report, run);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, 'scorecard.json'), JSON.stringify(summary, null, 2));
  process.stdout.write(`Measured ${summary.totalViolations} axe violations across ${summary.routeCount} routes (${summary.routesWithViolations} with violations). Audit revision ${summary.provenance.revision}.\n`);
}

if (require.main === module) {
  try { main(); } catch (error) {
    console.error('Accessibility scorecard unavailable:', error.message);
    process.exitCode = 1;
  }
}

module.exports = { summarize };
