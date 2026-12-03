'use strict';

const assert = require('node:assert/strict');

const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ORIGIN = 'https://ziontechgroup.com';
const REQUEST_TIMEOUT_MS = 15_000;
const HTTP_OK = 200;
const MOVED_PERMANENTLY = 301;
const FOUND = 302;
const SEE_OTHER = 303;
const TEMPORARY_REDIRECT = 307;
const PERMANENT_REDIRECT = 308;
const REDIRECT_STATUSES = [MOVED_PERMANENTLY, FOUND, SEE_OTHER, TEMPORARY_REDIRECT, PERMANENT_REDIRECT];
const PAGES = [
  ['/discovery/', 'pt-br', '/discovery/', /gratuit[oa]/i, /solicitar.*e-mail/i],
  ['/pt/discovery/', 'pt-br', '/discovery/', /gratuit[oa]/i, /solicitar.*e-mail/i],
  ['/en/discovery/', 'en', '/en/discovery/', /\bfree\b/i, /request.*email/i],
  ['/es/discovery/', 'es', '/es/discovery/', /gratuit[oa]/i, /solicitar.*correo/i],
  ['/fr/discovery/', 'fr', '/fr/discovery/', /gratuit/i, /demand.*courriel/i],
  ['/de/discovery/', 'de', '/de/discovery/', /kostenlos/i, /e-mail.*anfordern/i],
];
const ALTERNATES = Object.fromEntries(PAGES.map(([, lang, canonical]) => [lang, ORIGIN + canonical]));
ALTERNATES['x-default'] = ORIGIN + '/en/discovery/';

function inspectHtml(raw, page) {
  const [route, lang, canonical, free, requestsEmail] = page;
  const parsed = JSON.parse(execFileSync('python3', [path.join(__dirname, 'discovery-page-structure.py')], {
    input: raw, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024,
  }));
  assert.deepEqual(parsed.languages, [lang], route + ': document language');
  assert.equal(parsed.headings.length, 1, route + ': one primary heading');
  assert.match(parsed.headings[0], free, route + ': free offer heading');

  const links = parsed.links;
  assert.deepEqual(links.filter(({ rel }) => rel?.toLowerCase() === 'canonical').map(({ href }) => href),
    [ORIGIN + canonical], route + ': canonical destination');
  const alternates = links.filter(({ rel, hreflang }) => rel?.toLowerCase() === 'alternate' && hreflang);
  assert.equal(alternates.length, Object.keys(ALTERNATES).length, route + ': alternate language count');
  assert.deepEqual(Object.fromEntries(alternates.map(({ hreflang, href }) => [hreflang.toLowerCase(), href])),
    ALTERNATES, route + ': reciprocal locale destinations');

  assert.equal(parsed.forms.length, 1, route + ': one Discovery questionnaire');
  const [form] = parsed.forms;
  assert.equal(form.method, 'post', route + ': questionnaire markup');
  assert.equal(form.actions.length, 1, route + ': one questionnaire action');
  assert.match(form.actions[0], requestsEmail, route + ': questionnaire offers an email copy request');
  assert.ok(parsed.commercial, route + ': Commercial mailbox disclosure');
}

async function readPage(route, fetchPage) {
  let url = new URL(route, ORIGIN);
  for (let redirects = 0; redirects <= 2; redirects += 1) {
    let response;
    try {
      response = await fetchPage(url, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: Object.fromEntries([['Accept', 'text/html'], ['Cache-Control', 'no-cache']]),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error('GET ' + url.pathname + ' failed: ' + message, { cause: error });
    }
    if (REDIRECT_STATUSES.includes(response.status)) {
      const location = response.headers.get('location');
      assert.ok(location && redirects < 2, route + ': valid bounded redirect');
      const next = new URL(location, url);
      const allowed = route === '/pt/discovery/' && next.pathname === '/discovery/';
      assert.ok(allowed && next.origin === ORIGIN && !next.search && !next.hash && !next.username && !next.password,
        route + ': expected same-origin canonical redirect');
      url = next;
    } else {
      assert.equal(response.status, HTTP_OK, route + ': HTTP status');
      assert.match(response.headers.get('content-type') ?? '', /^text\/html(?:;|$)/i, route + ': HTML response');
      return response.text();
    }
  }
  throw new Error(route + ': redirect limit reached');
}

function smoke(fetchPage = globalThis.fetch) {
  const checked = PAGES.reduce(
    (pending, page) => pending.then(() =>
      readPage(page[0], fetchPage)
        .then((raw) => inspectHtml(raw, page))
        .catch((error) => {
          const message = error instanceof Error ? error.message : String(error);
          throw new Error('Discovery check for ' + page[0] + ': ' + message, { cause: error });
        })),
    Promise.resolve(),
  );
  return checked.then(() => PAGES.map(([route]) => route));
}

if (require.main === module) {
  smoke().then((paths) => {
    process.stdout.write('PASS: ' + paths.length + ' public Discovery routes in five languages; GET-only.\n');
    process.stdout.write('No form submission, delivery-provider request or inbox validation was performed.\n');
  }).catch((error) => {
    console.error('Discovery publication smoke failed: ' + error.message);
    process.exitCode = 1;
  });
}

module.exports = { smoke };
