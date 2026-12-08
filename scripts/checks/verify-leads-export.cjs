const fs = require('node:fs');
const path = require('node:path');

const repo = process.cwd();
const outDir = path.join(repo, 'out');
const statePath = path.join(repo, 'automation/reports/leads-verification-state.json');
const issueSampleLimit = 50;
const routeCodePattern = /\.(?:[cm]?[jt]sx?|mdx?)$/;
const appRoutePattern = /^(?:page|route)\.(?:[cm]?[jt]sx?|mdx?)$/;

function statIfPresent(filePath) {
  try {
    return fs.lstatSync(filePath);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
}

function isExportFile(filePath) {
  return statIfPresent(filePath)?.isFile() ?? false;
}

function containsRouteSource(directory, kind) {
  const pending = [directory];
  while (pending.length) {
    const current = pending.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (kind === 'app' && entry.name.startsWith('_')) {
        continue;
      }
      if (entry.isSymbolicLink()) {
        return true;
      }
      if (entry.isDirectory()) {
        pending.push(path.join(current, entry.name));
      } else if ((kind === 'app' ? appRoutePattern : routeCodePattern).test(entry.name)) {
        return true;
      }
    }
  }
  return false;
}

function isTransparentGroup(name, kind) {
  return kind === 'app' && (/^\(.+\)$/.test(name) || name.startsWith('@'));
}

function routeEntryConflicts(entry, name, kind, sourcePath) {
  const uncertainPrefix = entry.name.startsWith('[') || entry.name.startsWith('(');
  if (entry.isSymbolicLink()) {
    return entry.name === name || isTransparentGroup(entry.name, kind) || uncertainPrefix;
  }
  if (entry.isDirectory()) {
    return (entry.name === name || uncertainPrefix) && containsRouteSource(sourcePath, kind);
  }
  return kind === 'pages' && routeCodePattern.test(entry.name)
    && (entry.name.replace(routeCodePattern, '') === name || uncertainPrefix);
}

function hasRoutePrefix(name) {
  for (const kind of ['app', 'pages']) {
    for (const sourceRoot of [path.join(repo, kind), path.join(repo, 'src', kind)]) {
      const rootStat = statIfPresent(sourceRoot);
      if (!rootStat) {
        continue;
      }
      if (!rootStat.isDirectory()) {
        return true;
      }
      const pending = [sourceRoot];
      while (pending.length) {
        const current = pending.pop();
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
          const sourcePath = path.join(current, entry.name);
          if (entry.isDirectory() && isTransparentGroup(entry.name, kind)) {
            pending.push(sourcePath);
          } else if (routeEntryConflicts(entry, name, kind, sourcePath)) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function isDocumentedStaticDirectory(name) {
  const publicRoot = path.join(repo, 'public');
  const sourcePath = path.join(publicRoot, name);
  if (!statIfPresent(publicRoot)?.isDirectory() || !statIfPresent(sourcePath)?.isDirectory()) {
    return false;
  }
  const pending = [sourcePath];
  let fileCount = 0;
  while (pending.length) {
    const current = pending.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        pending.push(path.join(current, entry.name));
      } else if (!entry.isFile() || /\.html?$/i.test(entry.name)) {
        return false;
      } else {
        fileCount++;
      }
    }
  }
  // A source-backed asset tree is exempt only when no route source conflicts.
  // Unknown or nested-only route prefixes remain conservative review failures.
  return fileCount > 0 && !hasRoutePrefix(name);
}

function checkRouteFiles() {
  try {
    // Never create build output while checking whether a build produced it.
    const entries = fs.readdirSync(outDir, { withFileTypes: true })
      .filter(entry => !entry.name.startsWith('_') && !entry.isFile());
    const rootExportPresent = isExportFile(path.join(outDir, 'index.html'));
    const unexported = rootExportPresent ? [] : ['index.html'];
    const staticDirectories = [];
    for (const entry of entries) {
      const pageRoot = path.join(outDir, entry.name, 'index.html');
      if (entry.isDirectory() && isExportFile(pageRoot)) {
        continue;
      }
      if (entry.isDirectory() && isDocumentedStaticDirectory(entry.name)) {
        staticDirectories.push(entry.name);
      } else {
        unexported.push(entry.name);
      }
    }
    return {
      total: entries.length,
      rootExportPresent,
      issueCount: unexported.length,
      unexported: unexported.slice(0, issueSampleLimit),
      staticDirectories,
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

