'use strict';

const fs = require('node:fs');

const gitShaLength = 40;
const events = new Set(['pull_request', 'push', 'schedule', 'workflow_dispatch']);

function diagnostics(report) {
  if (!Array.isArray(report) || report.length === 0) {
    throw new Error('Missing result files');
  }
  const totals = { files: report.length, affectedFiles: 0, errors: 0, warnings: 0, fatalErrors: 0 };
  for (const row of report) {
    if (!Array.isArray(row?.messages)) {
      throw new Error('Invalid result file');
    }
    let affected = false;
    for (const entry of row.messages) {
      if (entry?.severity === 2) {
        totals.errors++;
        affected = true;
        if (entry.fatal === true) {
          totals.fatalErrors++;
        }
      } else if (entry?.severity === 1) {
        totals.warnings++;
        affected = true;
      } else {
        throw new Error('Invalid result severity');
      }
    }
    if (affected) {
      totals.affectedFiles++;
    }
  }
  return totals;
}

function renderSummary(env, readReport) {
  const runEvent = events.has(env.GITHUB_EVENT_NAME) ? env.GITHUB_EVENT_NAME : 'unknown';
  const sha = env.ESLINT_CHECKED_SHA;
  const checked = typeof sha === 'string' && sha.length === gitShaLength && /^[0-9a-f]+$/i.test(sha)
    ? sha.toLowerCase()
    : 'unavailable';
  const status = env.ESLINT_EXIT_CODE;
  const lines = [
    '## Autonomous ESLint',
    '',
    '- Trigger: ' + runEvent,
    '- Checked commit: ' + checked,
    '- Warning limit: 0 (unchanged)',
  ];
  if (status === '0' || status === '1') {
    lines.push('- Lint exit: ' + status + (status === '0' ? ' (command passed)' : ' (diagnostics reported)'));
    try {
      const totals = diagnostics(readReport());
      const found = totals.errors + totals.warnings;
      if ((status === '0' && found !== 0) || (status === '1' && found === 0)) {
        throw new Error('Report does not match lint exit');
      }
      lines.push(
        '- Files checked: ' + totals.files,
        '- Files with diagnostics: ' + totals.affectedFiles,
        '- Errors: ' + totals.errors + ' (including ' + totals.fatalErrors + ' fatal)',
        '- Warnings: ' + totals.warnings,
      );
    } catch {
      lines.push('- Report unavailable, invalid, or inconsistent with the lint exit. Counts not verified.');
    }
  } else if (status === '2') {
    lines.push('- Lint did not complete normally (exit 2). See the lint step; counts not verified.');
  } else if (!status) {
    lines.push('- Lint did not return a status. See setup and lint steps; counts not verified.');
  } else {
    lines.push('- Lint returned an unexpected status. See the lint step; counts not verified.');
  }
  lines.push('- See the existing lint step and report artifact for details.', '');
  return lines.join('\n');
}

function writeSummary(env, fileSystem = fs) {
  const outputPath = env.GITHUB_STEP_SUMMARY;
  if (!outputPath) {
    return;
  }
  const summary = renderSummary(env, () => JSON.parse(fileSystem.readFileSync('/tmp/eslint-report.json', 'utf8')));
  fileSystem.appendFileSync(outputPath, summary, 'utf8');
}

if (require.main === module) {
  try {
    writeSummary(process.env);
  } catch {
    console.error('Unable to write the ESLint run summary.');
    process.exitCode = 1;
  }
}

module.exports = { writeSummary };
