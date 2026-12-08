const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const outDir = path.join(process.cwd(), 'out');
const reportPath = path.join(process.cwd(), 'external-links-report.json');
const MAX_CONCURRENCY = 6;
const REQUEST_TIMEOUT = 8000;
const USER_AGENT = 'ZionTechGroup-LinkChecker/1.0 (+https://ziontechgroup.com)';
const HTTP_ERROR_STATUS = 400;
const MAX_REPORT_LINKS = 200;
const MAX_DISPLAY_LINKS = 10;

function log(message) {
  process.stdout.write(`${message}\n`);
}

function walk(dir) {
  const items = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const item of items) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      results.push(...walk(full));
    } else if (item.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function extractLinks(file) {
  const content = fs.readFileSync(file, 'utf8');
  const hrefRegex = /(?:href|src)=["']([^"']+)["']/gi;
  const urls = new Set();
  let match;
  while ((match = hrefRegex.exec(content)) !== null) {
    const url = match[1];
    if (!url || url.startsWith('data:') || url.startsWith('javascript:') || url.startsWith('blob:') || url.startsWith('#')) {
      continue;
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      urls.add(url);
    }
  }
  return Array.from(urls);
}

function request(url) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    const headers = { accept: '*/*' };
    headers['user-agent'] = USER_AGENT;
    const req = mod.get(url, { headers, timeout: REQUEST_TIMEOUT }, (res) => {
      // Only the response status is needed; drain without retaining the body.
      res.resume();
      res.on('end', () => resolve({ url, status: res.statusCode }));
    });
    req.on('error', () => resolve({ url, status: null }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ url, status: null });
    });
  });
}

async function main() {
  if (!fs.existsSync(outDir)) {
    log('No out/ directory. Exiting.');
    process.exit(0);
  }
  const files = walk(outDir);
  log(`Scanning ${files.length} HTML files for external links...`);
  const queue = [];
  const seen = new Set();
  for (const file of files) {
    for (const url of extractLinks(file)) {
      if (!seen.has(url)) {
        seen.add(url);
        queue.push(url);
      }
    }
  }
  log(`Found ${queue.length} unique external URLs.`);
  const broken = [];
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      const result = await request(url).catch((error) => {
        throw new Error(`External link request failed for ${url}`, { cause: error });
      });
      if (result.status === null || result.status >= HTTP_ERROR_STATUS) {
        broken.push({ url, status: result.status });
      }
    }
  }
  const workers = [];
  for (let i = 0; i < Math.min(MAX_CONCURRENCY, queue.length || 1); i++) {
    workers.push(worker());
  }
  await Promise.all(workers).catch((error) => {
    throw new Error('External link scan did not complete', { cause: error });
  });
  const sorted = broken.sort((a, b) => (a.status || 0) - (b.status || 0));
  const report = {
    generatedAt: new Date().toISOString(),
    totalExternalUrls: seen.size,
    brokenCount: sorted.length,
    broken: sorted.slice(0, MAX_REPORT_LINKS),
  };
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  log(`Report written to ${reportPath}`);
  log(`Broken external links: ${sorted.length}`);
  if (sorted.length) {
    log('First 10 broken links:');
    for (const item of sorted.slice(0, MAX_DISPLAY_LINKS)) {
      log(`  ${item.url} => ${item.status}`);
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

