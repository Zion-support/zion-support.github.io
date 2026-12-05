'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { smoke } = require('./test-discovery-live.cjs');

const root = 'https://ziontechgroup.com';
const alternate = { 'pt-br': '/discovery/', en: '/en/discovery/', es: '/es/discovery/', fr: '/fr/discovery/', de: '/de/discovery/', 'x-default': '/en/discovery/' };
const localized = {
  'pt-br': ['Discovery online e gratuito', 'Ver recomendações e solicitar cópia por e-mail'],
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

function response(content, status = 200, type = 'text/html; charset=UTF-8', headers = {}) {
  return new Response(content, { status, headers: { 'content-type': type, ...headers } });
}

function fake(override = () => null) {
  const paths = [];
  return {
    paths,
    get: async (url, init) => {
      assert.equal(url.origin, root);
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'manual');
      assert.ok(init.signal instanceof AbortSignal);
      assert.equal(init.body, undefined);
      paths.push(url.pathname);
      return override(url.pathname) ?? response(page(url.pathname));
    },
  };
}

test('reads six routes in five languages with GET only', async () => {
  const f = fake();
  assert.equal((await smoke(f.get)).length, 6);
  assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/', '/en/discovery/', '/es/discovery/', '/fr/discovery/', '/de/discovery/']);
});

test('Portuguese alias may redirect only to the same-origin canonical questionnaire', async () => {
  const f = fake((path) => path === '/pt/discovery/' ? response('', 301, 'text/plain', { location: '/discovery/' }) : null);
  await smoke(f.get);
  assert.equal(f.paths.filter((path) => path === '/discovery/').length, 2);
});

test('does not follow a cross-origin redirect', async () => {
  const f = fake((path) => path === '/pt/discovery/' ? response('', 302, 'text/plain', { location: 'https://example.invalid/discovery/' }) : null);
  await assert.rejects(smoke(f.get), /same-origin/);
  assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/']);
});

test('rejects non-200 and non-HTML responses', async () => {
  await assert.rejects(smoke(fake(() => response('Not found', 404)).get), /HTTP status/);
  await assert.rejects(smoke(fake(() => response('{}', 200, 'application\/json')).get), /HTML response/);
});

test('rejects drift in canonical target, locale and reciprocal links', async () => {
  await assert.rejects(smoke(fake((path) => response(page(path).replace("rel=canonical", 'rel=broken'))).get), /canonical/);
  await assert.rejects(smoke(fake((path) => response(page(path).replace("lang='pt-br'", "lang='en'"))).get), /document language/);
  await assert.rejects(smoke(fake((path) => response(page(path).replace('/fr/discovery/', '/oops/'))).get), /reciprocal/);
});

test('rejects a paid discovery heading and a failed button contract', async () => {
  await assert.rejects(smoke(fake((path) => response(page(path).replace('e gratuito', 'por R$ 99'))).get), /free offer/);
  await assert.rejects(smoke(fake((path) => response(page(path).replace(localized['pt-br'][1], 'Receber meu Discovery'))).get), /email copy request/);
});

test('a commented questionnaire is not evidence', async () => {
  await assert.rejects(smoke(fake((path) => response(page(path).replace('<form', '<!-- <form').replace('</form>', '</form> -->'))).get),
    /one Discovery questionnaire/);
});

test('rejects redirect of any of the actual five canonical pages', async () => {
  await assert.rejects(smoke(fake(() => response('', 302, 'text/plain', { location: '/en/discovery/' })).get), /same-origin/);
});
