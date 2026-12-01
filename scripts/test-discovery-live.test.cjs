'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { smoke } = require('./test-discovery-live.cjs');

const root = 'https://ziontechgroup.com';
const HTTP_OK = 200;
const MOVED_PERMANENTLY = 301;
const FOUND = 302;
const NOT_FOUND = 404;
const alternate = Object.fromEntries([
  ['pt-br', '/discovery/'], ['en', '/en/discovery/'], ['es', '/es/discovery/'],
  ['fr', '/fr/discovery/'], ['de', '/de/discovery/'], ['x-default', '/en/discovery/'],
]);
const localized = Object.fromEntries([
  ['pt-br', ['Discovery online e gratuito', 'Ver recomendações e solicitar cópia por e-mail']],
  ['en', ['Free online Discovery', 'See recommendations and request an email']],
  ['es', ['Discovery gratuito en línea', 'Ver recomendaciones y solicitar una copia por correo']],
  ['fr', ['Discovery gratuit en ligne', 'Voir les recommandations et demander une copie par courriel']],
  ['de', ['Kostenloser Online-Discovery', 'Empfehlungen anzeigen und eine Kopie per E-Mail anfordern']],
]);

function page(path) {
  const section = path.split('/')[1];
  const lang = section === 'discovery' || section === 'pt' ? 'pt-br' : section;
  const [title, action] = localized[lang];
  return `<!doctype html><html lang='${lang}'><head><link href='${root}${alternate[lang]}' rel=canonical>` +
    Object.entries(alternate).map(([l, url]) => `<link href='${root}${url}' hreflang='${l}' rel=alternate>`).join('') +
    `</head><body><h1>${title}</h1><form method=post id=dq><button disabled type=submit>${action}</button></form><p>commercial@ziontechgroup.com</p></body></html>`;
}

function response(content, status = HTTP_OK, type = 'text/html; charset=UTF-8', headers = {}) {
  return new Response(content, { status, headers: { ...Object.fromEntries([['content-type', type]]), ...headers } });
}

function fake(override = () => null) {
  const paths = [];
  return {
    paths,
    get: (url, init) => Promise.resolve().then(() => {
      assert.equal(url.origin, root);
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'manual');
      assert.deepEqual(init.headers, Object.fromEntries([['Accept', 'text/html'], ['Cache-Control', 'no-cache']]));
      assert.ok(init.signal instanceof AbortSignal);
      assert.equal(init.body, undefined);
      paths.push(url.pathname);
      return override(url.pathname) ?? response(page(url.pathname));
    }),
  };
}

test('reads six routes in five languages with GET only', () => {
  const f = fake();
  return smoke(f.get).then((paths) => {
    assert.equal(paths.length, 6);
    assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/', '/en/discovery/', '/es/discovery/', '/fr/discovery/', '/de/discovery/']);
  });
});

test('Portuguese alias may redirect only to the same-origin canonical questionnaire', () => {
  const f = fake((path) => path === '/pt/discovery/' ? response('', MOVED_PERMANENTLY, 'text/plain', { location: '/discovery/' }) : null);
  return smoke(f.get).then(() => {
    assert.equal(f.paths.filter((path) => path === '/discovery/').length, 2);
  });
});

test('does not follow a cross-origin redirect', () => {
  const f = fake((path) => path === '/pt/discovery/' ? response('', FOUND, 'text/plain', { location: 'https://example.invalid/discovery/' }) : null);
  return assert.rejects(smoke(f.get), /same-origin/).then(() => {
    assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/']);
  });
});

test('rejects non-200 and non-HTML responses', () =>
  assert.rejects(smoke(fake(() => response('Not found', NOT_FOUND)).get), /HTTP status/)
    .then(() => assert.rejects(smoke(fake(() => response('{}', HTTP_OK, 'application/json')).get), /HTML response/)));

test('rejects drift in canonical target, locale and reciprocal links', () =>
  assert.rejects(smoke(fake((path) => response(page(path).replace("rel=canonical", 'rel=broken'))).get), /canonical/)
    .then(() => assert.rejects(smoke(fake((path) => response(page(path).replace("lang='pt-br'", "lang='en'"))).get), /document language/))
    .then(() => assert.rejects(smoke(fake((path) => response(page(path).replace('/fr/discovery/', '/oops/'))).get), /reciprocal/)));

test('rejects a paid discovery heading and a failed button contract', () =>
  assert.rejects(smoke(fake((path) => response(page(path).replace('e gratuito', 'por R$ 99'))).get), /free offer/)
    .then(() => assert.rejects(smoke(fake((path) => response(page(path).replace(localized['pt-br'][1], 'Receber meu Discovery'))).get), /email copy request/)));

test('a commented questionnaire is not evidence', () =>
  assert.rejects(smoke(fake((path) => response(page(path).replace('<form', '<!-- <form').replace('</form>', '</form> -->'))).get),
    /one Discovery questionnaire/));

test('rejects redirect of any of the actual five canonical pages', () =>
  assert.rejects(smoke(fake(() => response('', FOUND, 'text/plain', { location: '/en/discovery/' })).get), /same-origin/));

test('rejects a failed GET with the route and original cause, without checking later routes', () => {
  const cause = new Error('simulated offline transport failure');
  const f = fake(() => { throw cause; });
  return assert.rejects(smoke(f.get), (error) => {
    assert.equal(error.message, 'Discovery check for /discovery/: GET /discovery/ failed: simulated offline transport failure');
    assert.equal(error.cause.cause, cause);
    return true;
  }).then(() => {
    assert.deepEqual(f.paths, ['/discovery/']);
  });
});

test('preserves both the requested alias and the failed redirected GET path', () => {
  const cause = new Error('simulated offline redirect transport failure');
  const f = fake((path) => {
    if (path === '/pt/discovery/') {
      return response('', MOVED_PERMANENTLY, 'text/plain', { location: '/discovery/' });
    }
    if (f.paths.length === 3) {
      throw cause;
    }
    return null;
  });
  return assert.rejects(smoke(f.get), (error) => {
    assert.equal(error.message, 'Discovery check for /pt/discovery/: GET /discovery/ failed: simulated offline redirect transport failure');
    assert.equal(error.cause.cause, cause);
    return true;
  }).then(() => {
    assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/', '/discovery/']);
  });
});

test('preserves the route and original cause when reading the HTML body fails', () => {
  const cause = new Error('simulated offline body failure');
  const f = fake(() => ({
    status: HTTP_OK,
    headers: new Headers(Object.fromEntries([['content-type', 'text/html']])),
    text: () => Promise.reject(cause),
  }));
  return assert.rejects(smoke(f.get), (error) => {
    assert.equal(error.message, 'Discovery check for /discovery/: simulated offline body failure');
    assert.equal(error.cause, cause);
    return true;
  }).then(() => {
    assert.deepEqual(f.paths, ['/discovery/']);
  });
});

test('preserves the failing locale and assertion cause for invalid markup', () => {
  const f = fake((path) => path === '/es/discovery/' ? response(page(path).replace('rel=canonical', 'rel=broken')) : null);
  return assert.rejects(smoke(f.get), (error) => {
    assert.match(error.message, /^Discovery check for \/es\/discovery\/: \/es\/discovery\/: canonical destination/);
    assert.ok(error.cause instanceof assert.AssertionError);
    return true;
  }).then(() => {
    assert.deepEqual(f.paths, ['/discovery/', '/pt/discovery/', '/en/discovery/', '/es/discovery/']);
  });
});
