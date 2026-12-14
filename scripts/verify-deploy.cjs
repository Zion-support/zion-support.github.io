const fs = require('fs');
const path = require('path');
const https = require('https');
const { execFileSync } = require('child_process');

const repo = 'Zion-support/zion-support.github.io';
const tokenFile = path.join(process.env.USERPROFILE || process.env.HOME, '.gh_token');
const token = fs.readFileSync(tokenFile, 'utf8').trim();
const cwd = process.cwd();
const requestTimeoutMs = 30_000;
const httpSuccessStart = 200;
const httpSuccessEnd = 300;

function request(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = Object.fromEntries([
      ['Authorization', `token ${token}`],
      ['Accept', 'application/vnd.github+json'],
      ['User-Agent', 'Hermes-Agent'],
      ...(payload ? [['Content-Type', 'application/json']] : []),
    ]);
    const req = https.request({
      hostname: 'api.github.com',
      path: urlPath,
      method,
      headers,
    }, res => {
      let raw = '';
      res.on('error', reject);
      res.on('aborted', () => reject(new Error('GitHub Pages response was aborted')));
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        if (!(res.statusCode >= httpSuccessStart && res.statusCode < httpSuccessEnd)) {
          reject(new Error(`GitHub Pages request failed: HTTP ${res.statusCode}`));
          return;
        }
        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new Error('GitHub Pages response was not valid JSON'));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(requestTimeoutMs, () => req.destroy(new Error('GitHub Pages request timed out')));
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

function probe(url) {
  try {
    const out = execFileSync('curl', ['-fsS', '--max-time', '30', '-o', '/dev/null', '-w', '%{http_code}', url], {
      encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: requestTimeoutMs,
    });
    return out.trim();
  } catch {
    return '000';
  }
}

request('GET', `/repos/${repo}/pages`).then(pagesResp => {
  if (!pagesResp || typeof pagesResp.html_url !== 'string' || !/^https?:\/\//.test(pagesResp.html_url)) {
    throw new Error('GitHub Pages response did not contain an HTTP(S) site URL');
  }
  const report = {
    verifiedAt: new Date().toISOString(),
    pages: {
      status: pagesResp.status,
      buildType: pagesResp.build_type,
      sourceBranch: pagesResp.source?.branch,
      htmlUrl: pagesResp.html_url,
      custom404: pagesResp.custom_404,
      httpsEnforced: pagesResp.https_enforced,
    },
    live: {
      home: probe(pagesResp.html_url),
      services: probe(pagesResp.html_url.replace(/\/+$/, '') + '/services/'),
    },
    artifacts: {
      outIndex: fs.existsSync(path.join(cwd, 'out', 'index.html')),
      sitemap: fs.existsSync(path.join(cwd, 'out', 'sitemap.xml')),
    },
  };
  const outDir = path.join(cwd, 'automation', 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'deploy-verification-latest.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  process.stdout.write(`wrote ${outFile}\n`);
  if (report.live.home === '200' && report.live.services === '200') {
    process.stdout.write('pages live OK\n');
  } else {
    console.error(`pages live failed home=${report.live.home} services=${report.live.services}`);
    process.exitCode = 1;
  }
}).catch(err => {
  console.error('verify-deploy failed:', err.message);
  process.exitCode = 1;
});
