const fs = require('node:fs');
const path = require('node:path');

const repo = process.cwd();
const outDir = path.join(repo, 'out');
const statePath = path.join(repo, 'automation/reports/leads-verification-state.json');
const issueSampleLimit = 50;

function isExportFile(filePath) {
  try {
    return fs.lstatSync(filePath).isFile();
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return false;
    }
    throw error;
  }
}

function checkRouteFiles() {
  try {
    // Never create build output while checking whether a build produced it.
    const entries = fs.readdirSync(outDir, { withFileTypes: true })
      .filter(entry => !entry.name.startsWith('_') && !entry.isFile());
    const rootExportPresent = isExportFile(path.join(outDir, 'index.html'));
    const unexported = rootExportPresent ? [] : ['index.html'];
    for (const entry of entries) {
      const pageRoot = path.join(outDir, entry.name, 'index.html');
      if (!entry.isDirectory() || !isExportFile(pageRoot)) {
        unexported.push(entry.name);
      }
    }
    return {
      total: entries.length,
      rootExportPresent,
      issueCount: unexported.length,
      unexported: unexported.slice(0, issueSampleLimit),
    };
  } catch (error) {
    return { total: 0, rootExportPresent: false, issueCount: 1, unexported: [error.message] };
  }
}

const issues = checkRouteFiles();
const passed = issues.rootExportPresent && issues.issueCount === 0;
const state = {
  checkedAt: new Date().toISOString(),
  buildStatus: passed ? 'route_check_passed' : 'route_check_failed',
  leadsExportStatus: 'not_checked',
  scope: 'root_and_top_level_route_files',
  routeIssues: issues,
  next: passed
    ? 'Route files passed this limited check; build completion and lead delivery need separate evidence.'
    : 'Fix the missing or unreadable route exports and run this check again.',
};
fs.mkdirSync(path.dirname(statePath), { recursive: true });
fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
process.stdout.write(`${JSON.stringify(state, null, 2)}\n`);
process.exit(passed ? 0 : 1);

