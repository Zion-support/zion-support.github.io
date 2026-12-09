// scripts/checks/sitemap-validate-check.cjs
// Validates sitemap artifacts after build when present, without failing every local run.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const repo = process.cwd();
const candidates = [
  path.join(repo, 'public/sitemap.xml'),
  path.join(repo, 'public/sitemap.xml.gz'),
  path.join(repo, 'out/sitemap.xml'),
  path.join(repo, 'out/sitemap.xml.gz'),
  path.join(repo, 'dist/sitemap.xml'),
  path.join(repo, 'dist/sitemap.xml.gz'),
];

const existing = candidates.filter((filePath) => fs.existsSync(filePath));

if (existing.length === 0) {
  process.stdout.write('sitemap validate pending_run=none\n');
  process.exit(0);
}

for (const filePath of existing) {
  const buf = fs.readFileSync(filePath);
  const unzipped = filePath.endsWith('.gz') ? zlib.gunzipSync(buf) : buf;
  const sitemapContent = unzipped.toString('utf8');

  if (!/<urlset[\s>]/.test(sitemapContent) && !/<sitemapindex[\s>]/.test(sitemapContent)) {
    console.error(`sitemap validate failed: missing urlset/sitemapindex in ${path.relative(repo, filePath)}`);
    process.exit(1);
  }
}

process.stdout.write(`sitemap validate ok files=${existing.length}\n`);
