const fs = require('fs');
const path = require('path');

const repo = process.cwd();
const outDir = path.join(repo, 'out');
const statePath = path.join(repo, 'automation/reports/leads-verification-state.json');
const MAX_REPORTED_ROUTE_ISSUES = 50;

function checkRouteFiles() {
  try {
    const entries = fs.readdirSync(outDir).filter(name => name && name !== '__next' && name !== '_not-found' && !name.startsWith('_'));
    const unexported = [];
    for (const name of entries) {
      const pageRoot = path.join(outDir, name, 'index.html');
      if (!fs.existsSync(pageRoot)) {
        unexported.push(name);
      }
    }
    return {
      inspected: true,
      total: entries.length,
      unexported: Array.from(new Set(unexported)).slice(0, MAX_REPORTED_ROUTE_ISSUES),
    };
  } catch (err) {
    return { inspected: false, total: 0, unexported: [err.message] };
  }
}

const issues = checkRouteFiles();
// This remains an advisory report: route-file presence is not proof of a build
// or a leads export. Inspect existing output without creating build artifacts.
const state = {
  checkedAt: new Date().toISOString(),
  buildStatus: 'not_verified',
  leadsExportStatus: 'not_checked',
  verificationScope: 'top_level_index_file_presence_only',
  routeIssues: issues,
  next: 'Verify the build and the leads export separately; this advisory report only inspects top-level index-file candidates.',
};
fs.mkdirSync(path.dirname(statePath), { recursive: true });
fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
process.stdout.write(`${JSON.stringify(state, null, 2)}\n`);
process.exit(0);
