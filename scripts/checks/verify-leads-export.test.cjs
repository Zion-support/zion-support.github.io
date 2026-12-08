'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const checker = path.join(__dirname, 'verify-leads-export.cjs');
const sampleLimit = 50;
const missingRouteCount = sampleLimit + 1;

function writeFile(root, relativePath, contents = '<html>fixture</html>') {
  const filePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}

function fixture(setup, verify) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-export-check-'));
  try {
    setup(root);
    const run = spawnSync(process.execPath, [checker], { cwd: root, encoding: 'utf8' });
    assert.ifError(run.error);
    const report = JSON.parse(fs.readFileSync(path.join(root, 'automation/reports/leads-verification-state.json'), 'utf8'));
    assert.deepEqual(JSON.parse(run.stdout), report);
    assert.equal(report.leadsExportStatus, 'not_checked');
    assert.equal(report.scope, 'root_and_top_level_route_files');
    verify(root, run, report);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('missing output fails without manufacturing a build directory', () => {
  fixture(() => {}, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.equal(fs.existsSync(path.join(root, 'out')), false);
    assert.equal(report.buildStatus, 'route_check_failed');
    assert.equal(report.routeIssues.rootExportPresent, false);
    assert.equal(report.routeIssues.issueCount, 1);
  });
});

test('empty output and an output file both fail', () => {
  for (const setup of [
    root => fs.mkdirSync(path.join(root, 'out')),
    root => writeFile(root, 'out', 'not a directory'),
  ]) {
    fixture(setup, (root, run, report) => {
      assert.equal(run.status, 1);
      assert.equal(report.buildStatus, 'route_check_failed');
      assert.equal(report.routeIssues.rootExportPresent, false);
    });
  }
});

test('valid route files pass without counting assets as routes or claiming lead delivery', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    writeFile(root, 'out/contact/index.html');
    writeFile(root, 'out/robots.txt', 'User-agent: *');
    writeFile(root, 'out/_next/runtime.js', 'fixture');
    writeFile(root, 'out/_not-found/index.html');
  }, (root, run, report) => {
    assert.equal(run.status, 0);
    assert.equal(report.buildStatus, 'route_check_passed');
    assert.equal(report.routeIssues.total, 1);
    assert.equal(report.routeIssues.issueCount, 0);
    assert.deepEqual(report.routeIssues.unexported, []);
    assert.equal(fs.readFileSync(path.join(root, 'out/robots.txt'), 'utf8'), 'User-agent: *');
  });
});

test('missing route index fails and records the affected route', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    fs.mkdirSync(path.join(root, 'out/contact'));
  }, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.deepEqual(report.routeIssues.unexported, ['contact']);
    assert.equal(report.routeIssues.issueCount, 1);
  });
});

test('a directory or symlink cannot stand in for an exported root file', () => {
  for (const setup of [
    root => fs.mkdirSync(path.join(root, 'out/index.html'), { recursive: true }),
    root => {
      writeFile(root, 'real-index.html');
      fs.mkdirSync(path.join(root, 'out'));
      fs.symlinkSync(path.join(root, 'real-index.html'), path.join(root, 'out/index.html'));
    },
  ]) {
    fixture(setup, (root, run, report) => {
      assert.equal(run.status, 1);
      assert.equal(report.routeIssues.rootExportPresent, false);
    });
  }
});

test('a symlinked route is reported without treating its target as an export', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    writeFile(root, 'elsewhere/index.html');
    fs.symlinkSync(path.join(root, 'elsewhere'), path.join(root, 'out/contact'), 'dir');
  }, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.deepEqual(report.routeIssues.unexported, ['contact']);
  });
});

test('the diagnostic sample does not reduce the total issue count', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    for (let index = 0; index < missingRouteCount; index++) {
      fs.mkdirSync(path.join(root, 'out', `route-${index}`));
    }
  }, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.equal(report.routeIssues.issueCount, missingRouteCount);
    assert.equal(report.routeIssues.unexported.length, sampleLimit);
  });
});

test('the repository static directories are classified from their public sources', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    for (const source of ['public', 'out']) {
      writeFile(root, `${source}/.well-known/security.txt`, 'Contact: fixture@example.invalid');
      writeFile(root, `${source}/.well-known/assetlinks.json`, '[]');
      // The real public/assets tree includes an index; keep that required page.
      writeFile(root, `${source}/assets/index.html`);
      writeFile(root, `${source}/assets/css/site.css`, 'body {}');
      writeFile(root, `${source}/assets/js/site.js`, 'fixture');
    }
  }, (root, run, report) => {
    assert.equal(run.status, 0);
    assert.deepEqual(report.routeIssues.staticDirectories, ['.well-known']);
    assert.deepEqual(report.routeIssues.unexported, []);
    assert.equal(fs.readFileSync(path.join(root, 'public/.well-known/assetlinks.json'), 'utf8'), '[]');
  });
});

test('a nonempty public asset tree with no route source can omit a route index', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    writeFile(root, 'public/images/icons/logo.svg', '<svg/>');
    writeFile(root, 'out/images/icons/logo.svg', '<svg/>');
    writeFile(root, 'app/images/helpers.ts', 'export const color = "blue";');
  }, (root, run, report) => {
    assert.equal(run.status, 0);
    assert.deepEqual(report.routeIssues.staticDirectories, ['images']);
    assert.equal(report.routeIssues.issueCount, 0);
  });
});

test('an asset-looking directory without source evidence remains a failure', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    writeFile(root, 'out/assets/logo.svg', '<svg/>');
  }, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.deepEqual(report.routeIssues.staticDirectories, []);
    assert.deepEqual(report.routeIssues.unexported, ['assets']);
  });
});

test('a missing public HTML export cannot be exempted as a static directory', () => {
  fixture(root => {
    writeFile(root, 'out/index.html');
    writeFile(root, 'public/assets/index.html');
    writeFile(root, 'public/assets/logo.svg', '<svg/>');
    writeFile(root, 'out/assets/logo.svg', '<svg/>');
  }, (root, run, report) => {
    assert.equal(run.status, 1);
    assert.deepEqual(report.routeIssues.staticDirectories, []);
    assert.deepEqual(report.routeIssues.unexported, ['assets']);
  });
});

test('route sources and uncertain dynamic prefixes prevent a static exemption', () => {
  for (const source of [
    'app/images/page.tsx',
    'app/(marketing)/images/page.tsx',
    'app/@panel/images/page.tsx',
    'src/app/images/page.tsx',
    'pages/images.tsx',
    'src/pages/images/index.tsx',
    'app/[slug]/page.tsx',
    // Nested-only prefixes stay conservative: this limited check needs review.
    'app/images/nested/page.tsx',
  ]) {
    fixture(root => {
      writeFile(root, 'out/index.html');
      writeFile(root, 'public/images/logo.svg', '<svg/>');
      writeFile(root, 'out/images/logo.svg', '<svg/>');
      writeFile(root, source, 'export default function Page() {}');
    }, (root, run, report) => {
      assert.equal(run.status, 1, source);
      assert.deepEqual(report.routeIssues.staticDirectories, [], source);
      assert.deepEqual(report.routeIssues.unexported, ['images'], source);
    });
  }
});

test('empty or symlinked public sources cannot justify a static exemption', () => {
  for (const setup of [
    root => fs.mkdirSync(path.join(root, 'public/images'), { recursive: true }),
    root => {
      writeFile(root, 'real-public/images/logo.svg', '<svg/>');
      fs.symlinkSync(path.join(root, 'real-public'), path.join(root, 'public'), 'dir');
    },
    root => {
      writeFile(root, 'outside/logo.svg', '<svg/>');
      fs.mkdirSync(path.join(root, 'public'));
      fs.symlinkSync(path.join(root, 'outside'), path.join(root, 'public/images'), 'dir');
    },
    root => {
      writeFile(root, 'outside/logo.svg', '<svg/>');
      fs.mkdirSync(path.join(root, 'public/images'), { recursive: true });
      fs.symlinkSync(path.join(root, 'outside/logo.svg'), path.join(root, 'public/images/logo.svg'));
    },
  ]) {
    fixture(root => {
      writeFile(root, 'out/index.html');
      writeFile(root, 'out/images/logo.svg', '<svg/>');
      setup(root);
    }, (root, run, report) => {
      assert.equal(run.status, 1);
      assert.deepEqual(report.routeIssues.staticDirectories, []);
      assert.deepEqual(report.routeIssues.unexported, ['images']);
    });
  }
});
