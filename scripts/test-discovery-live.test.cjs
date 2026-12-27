'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { smoke } = require('./test-discovery-live.cjs');

const { constants: http } = require('node:http2');
const portuguese = 'pt-br';
const defaultLanguage = 'x-default';
const root = 'https://ziontechgroup.com';
const alternate = { [portuguese]: '/discovery/', en: '/en/discovery/', es: '/es/discovery/', fr: '/fr/discovery/', de: '/de/discovery/', [defaultLanguage]: '/en/discovery/' };
const localized = {
  [portuguese]: ['Discovery online e gratuito', 'Ver recomendações e solicitar cópia por e-mail'],
  en: ['Free online Discovery', 'See recommendations and request an email'],
  es: ['Discovery gratuito en línea', 'Ver recomendaciones y solicitar una copia por correo'],
  fr: ['Discovery gratuit en ligne', 'Voir les recommandations et demander une copie par courriel'],
  de: ['Kostenloser Online-Discovery', 'Empfehlungen anzeigen und eine Kopie per E-Mail anfordern'],
};

function page(path) {
  const section = path.split('/')[1];
  const lang = section === 'discovery' || section === 'pt' ? 'pt-br' : section;
  const [title, action] = localized[lang];
  return `<!doctype html><html lang='${lang}'><head><link href='${root}${alternate[lang]}' rel=canonical>` +
    Object.entries(alternate).map(([l, url]) => `<link href='${root}${url}' hreflang='${l}' rel=alternate>`).join('') +
    `</head><body><h1>${title}</h1><form method=post id=dq><button disabled type=submit>${action}</button></form><p>commercial@ziontechgroup.com</p></body></html>`;
}

function response(content, status = http.HTTP_STATUS_OK, type = 'text/html; charset=UTF-8', headers = {}) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('content-type', type);
  return new Response(content, { status, headers: responseHeaders });
}

function fake(override = () => null) {
  const paths = [];
  return {
    paths,
    get(url, init) {
      assert.equal(url.origin, root);
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'manual');
      assert.ok(init.signal instanceof AbortSignal);
      assert.equal(init.body, undefined);
      paths.push(url.pathname);
      return Promise.resolve(override(url.pathname) ?? response(page(url.pathname)));
    },
  };
}

test('reads six routes in five languages with GET only', () => {
  const fixture = fake();
  return smoke(fixture.get).then((routes) => {
    assert.equal(routes.length, 6);
    assert.deepEqual(fixture.paths, ['/discovery/', '/pt/discovery/', '/en/discovery/', '/es/discovery/', '/fr/discovery/', '/de/discovery/']);
  });
});

test('Portuguese alias may redirect only to the same-origin canonical questionnaire', () => {
  const fixture = fake((path) => path === '/pt/discovery/'
    ? response('', http.HTTP_STATUS_MOVED_PERMANENTLY, 'text/plain', { location: '/discovery/' })
    : null);
  return smoke(fixture.get).then(() => {
    assert.equal(fixture.paths.filter((path) => path === '/discovery/').length, 2);
  });
});

test('does not follow a cross-origin redirect', () => {
  const fixture = fake((path) => path === '/pt/discovery/'
    ? response('', http.HTTP_STATUS_FOUND, 'text/plain', { location: 'https://example.invalid/discovery/' })
    : null);
  return assert.rejects(smoke(fixture.get), /same-origin/).then(() => {
    assert.deepEqual(fixture.paths, ['/discovery/', '/pt/discovery/']);
  });
});

test('rejects a non-200 response', () =>
  assert.rejects(smoke(fake(() => response('Not found', http.HTTP_STATUS_NOT_FOUND)).get), /HTTP status/));

test('rejects a non-HTML response', () =>
  assert.rejects(smoke(fake(() => response('{}', http.HTTP_STATUS_OK, 'application/json')).get), /HTML response/));

const invalidPages = [
  ['incorrect canonical target', (html) => html.replace('rel=canonical', 'rel=broken'), /canonical/],
  ['incorrect document language', (html) => html.replace("lang='pt-br'", "lang='en'"), /document language/],
  ['incorrect reciprocal link', (html) => html.replace('/fr/discovery/', '/oops/'), /reciprocal/],
  ['paid Discovery heading', (html) => html.replace('e gratuito', 'por R$ 99'), /free offer/],
  ['missing email-copy action', (html) => html.replace(localized[portuguese][1], 'Receber meu Discovery'), /email copy request/],
  ['commented questionnaire', (html) => html.replace('<form', '<!-- <form').replace('</form>', '</form> -->'), /one Discovery questionnaire/],
];
for (const [name, change, expected] of invalidPages) {
  test('rejects ' + name, () =>
    assert.rejects(smoke(fake((path) => response(change(page(path)))).get), expected));
}

test('rejects redirect of any of the actual five canonical pages', () =>
  assert.rejects(smoke(fake(() => response('', http.HTTP_STATUS_FOUND, 'text/plain', { location: '/en/discovery/' })).get), /same-origin/));
