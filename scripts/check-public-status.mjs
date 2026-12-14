import { readFile } from 'node:fs/promises';

const expected = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Status | Zion Tech Group</title>\n<link rel=\"canonical\" href=\"https://ziontechgroup.com/status/\">\n</head>\n<body>\n<main>\n<h1>Zion Tech Group status</h1>\n<p>We do not currently publish real-time service availability here. If you are having trouble accessing a Zion service, please contact the Zion team through your usual support channel.</p>\n<p><a href=\"/\">Zion Tech Group home</a></p>\n</main>\n</body>\n</html>";
function checkStatus(html) {
  return html.replace(/\r\n/g, '\n').trim() === expected;
}

const live = process.argv.includes('--live');
const root = 'https://ziontechgroup.com';
const requestTimeoutMs = 10_000;
const httpOk = 200;
const targets = live ? ['/status/', '/status/index.html'] : ['status/index.html', 'public/status/index.html'];
let failed = false;
for (const target of targets) {
  try {
    let html;
    if (live) {
      const response = await fetch(root + target, {
        headers: new Headers([['Cache-Control', 'no-cache']]),
        redirect: 'error',
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      if (response.status !== httpOk) {
        throw new Error('Unexpected HTTP status');
      }
      html = await response.text();
    } else {
      html = await readFile(target, 'utf8');
    }
    if (!checkStatus(html)) {
      throw new Error('Public status differs from approved content');
    }
    process.stdout.write(`PASS ${target}\n`);
  } catch {
    // Never print page bodies or response error details.
    console.error('FAIL ' + target);
    failed = true;
  }
}
process.exitCode = failed ? 1 : 0;
