const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.resolve(process.cwd());
const SITE_ORIGIN = 'https://ziontechgroup.com';
const CRAWL_LIMIT = 120;
const REPORT_LIMIT = 50;
const PREVIEW_LIMIT = 20;
const candidates = ['out', 'docs', 'public'];
const existingRoot = candidates.find((name) => fs.existsSync(path.join(PROJECT_DIR, name)));
if (!existingRoot) {
  console.error('static root not found');
  process.exit(1);
}
const staticRoot = fs.realpathSync(path.join(PROJECT_DIR, existingRoot));

function log(message) {
  process.stdout.write(`${message}\n`);
}

function collect(dir) {
  const entries = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      // Do not follow directory symlinks out of the export or into a cycle.
      if (item.isDirectory()) {
        stack.push(full);
      } else if (item.isFile() && /\.html$/i.test(item.name)) {
        entries.push(path.relative(dir, full).split(path.sep).join('/'));
      }
    }
  }
  return entries.sort();
}

function routeFor(file) {
  const encoded = file.split('/').map(encodeURIComponent).join('/');
  // A directory index needs its trailing slash for relative-link resolution.
  return '/' + encoded.replace(/(^|\/)index\.html$/i, '$1');
}

function fileFor(url) {
  let decoded;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) {
    return null;
  }
  const local = path.resolve(staticRoot, '.' + decoded);
  const relative = path.relative(staticRoot, local);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return null;
  }
  const locations = url.endsWith('/')
    ? [path.join(local, 'index.html')]
    : path.extname(local)
      ? [local]
      : [local, `${local}.html`, path.join(local, 'index.html')];
  for (const location of locations) {
    try {
      const actual = fs.realpathSync(location);
      const withinRoot = path.relative(staticRoot, actual);
      if (!withinRoot.startsWith('..') && !path.isAbsolute(withinRoot) && fs.statSync(actual).isFile()) {
        return actual;
      }
    } catch {
      // Try the next supported static-export filename.
    }
  }
  return null;
}

const unique = [...new Set(collect(staticRoot).map(routeFor))];
log('root=' + existingRoot);
log('pages=' + unique.length);

const seen = new Set(unique);
const checked = new Set();
const broken = new Set();
const queue = unique.slice(0, CRAWL_LIMIT);
for (let i = 0; i < queue.length && checked.size < CRAWL_LIMIT; i++) {
  const url = queue[i];
  if (checked.has(url)) {
    continue;
  }
  checked.add(url);
  const file = fileFor(url);
  if (!file) {
    broken.add(url);
    continue;
  }
  if (!/\.html$/i.test(file)) {
    continue;
  }
  let html;
  try {
    html = fs.readFileSync(file, 'utf8');
  } catch {
    broken.add(url);
    continue;
  }
  const re = /\bhref\s*=\s*(["'])(.*?)\1/gi;
  let match;
  while ((match = re.exec(html))) {
    try {
      const resolved = new URL(match[2].trim(), `${SITE_ORIGIN}${url}`);
      if (resolved.origin !== SITE_ORIGIN) {
        continue;
      }
      const target = resolved.pathname;
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    } catch {
      // Malformed URLs cannot be resolved as local paths.
    }
  }
}

log('crawled=' + checked.size);
log('searched=' + seen.size);
const brokenReport = [...broken].slice(0, REPORT_LIMIT);
log('broken_count=' + brokenReport.length);
for (const url of brokenReport.slice(0, PREVIEW_LIMIT)) {
  log('broken=' + url);
}
