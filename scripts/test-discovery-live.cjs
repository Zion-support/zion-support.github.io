'use strict';

const assert = require('node:assert/strict');

const ORIGIN = 'https://ziontechgroup.com';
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

function attributes(tag) {
  return Object.fromEntries(Array.from(tag.matchAll(/([^\s<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g),
    ([, name, double, single, unquoted]) => [name.toLowerCase(), double ?? single ?? unquoted]));
}

function inspectHtml(raw, page) {
  const [route, lang, canonical, free, requestsEmail] = page;
  const html = raw.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const heads = [...html.matchAll(/<html\b[^>]*>/gi)];
  assert.equal(heads.length, 1, route + ': one HTML document');
  assert.equal(attributes(heads[0][0]).lang?.toLowerCase(), lang, route + ': document language');
  const heading = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)];
  assert.equal(heading.length, 1, route + ': one primary heading');
  assert.match(heading[0][1].replace(/<[^>]*>/g, ''), free, route + ': free offer heading');

  const links = (html.match(/<link\b[^>]*>/gi) ?? []).map(attributes);
  assert.deepEqual(links.filter(({ rel }) => rel?.toLowerCase() === 'canonical').map(({ href }) => href),
    [ORIGIN + canonical], route + ': canonical destination');
  const alternates = links.filter(({ rel, hreflang }) => rel?.toLowerCase() === 'alternate' && hreflang);
  assert.equal(alternates.length, Object.keys(ALTERNATES).length, route + ': alternate language count');
  assert.deepEqual(Object.fromEntries(alternates.map(({ hreflang, href }) => [hreflang.toLowerCase(), href])),
    ALTERNATES, route + ': reciprocal locale destinations');

  const forms = [...html.matchAll(/(<form\b[^>]*>)([\s\S]*?)<\/form\s*>/gi)]
    .filter(([, tag]) => attributes(tag).id === 'dq');
  assert.equal(forms.length, 1, route + ': one Discovery questionnaire');
  assert.equal(attributes(forms[0][1]).method?.toLowerCase(), 'post', route + ': questionnaire markup');
  const buttons = [...forms[0][2].matchAll(/(<button\b[^>]*>)([\s\S]*?)<\/button\s*>/gi)]
    .filter(([, tag]) => attributes(tag).type?.toLowerCase() === 'submit');
  assert.equal(buttons.length, 1, route + ': one questionnaire action');
  assert.match(buttons[0][2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' '), requestsEmail,
    route + ': questionnaire offers an email copy request');
  assert.match(html, /commercial@ziontechgroup\.com/i, route + ': Commercial mailbox disclosure');
}

async function readPage(route, fetchPage) {
  let url = new URL(route, ORIGIN);
  for (let redirects = 0; redirects <= 2; redirects += 1) {
    const response = await fetchPage(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: { Accept: 'text/html', 'Cache-Control': 'no-cache' },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      assert.ok(location && redirects < 2, route + ': valid bounded redirect');
      const next = new URL(location, url);
      const allowed = route === '/pt/discovery/' && next.pathname === '/discovery/';
      assert.ok(allowed && next.origin === ORIGIN && !next.search && !next.hash && !next.username && !next.password,
        route + ': expected same-origin canonical redirect');
      url = next;
    } else {
      assert.equal(response.status, 200, route + ': HTTP status');
      assert.match(response.headers.get('content-type') ?? '', /^text\/html(?:;|$)/i, route + ': HTML response');
      return response.text();
    }
  }
  throw new Error(route + ': redirect limit reached');
}

async function smoke(fetchPage = globalThis.fetch) {
  for (const page of PAGES) {
    inspectHtml(await readPage(page[0], fetchPage), page);
  }
  return PAGES.map(([route]) => route);
}

if (require.main === module) {
  smoke().then((paths) => {
    console.log('PASS: ' + paths.length + ' public Discovery routes in five languages; GET-only.');
    console.log('No form submission, delivery-provider request or inbox validation was performed.');
  }).catch((error) => {
    console.error('Discovery publication smoke failed: ' + error.message);
    process.exitCode = 1;
  });
}

module.exports = { smoke };
