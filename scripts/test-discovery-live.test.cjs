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

const questionGroups = ['aiuse', 'challenge', 'deploy', 'industry', 'outcome', 'size', 'speed'];
const splitText = {
  [portuguese]: ['Ver recomendações', 'Solicitar cópia por e-mail', 'opcional'],
  en: ['See recommendations', 'Request an email copy', 'optional'],
  es: ['Ver recomendaciones', 'Solicitar una copia por correo', 'opcional'],
  fr: ['Voir les recommandations', 'Demander une copie par courriel', 'facultatif'],
  de: ['Empfehlungen anzeigen', 'Kopie per E-Mail anfordern', 'optional'],
};

function splitPage(route) {
  const lang = /^(?:\/discovery|\/pt)\//.test(route) ? portuguese : route.split('/')[1];
  const [results, copy, optional] = splitText[lang];
  const questions = questionGroups.map((question) => `<input type=radio name=${question} required>`).join('');
  const quiz = `<form method=post id=dq>${questions}<button type=submit disabled>${results}</button></form>`;
  const email = `<details id=dq-copy-options hidden><summary>${copy} (${optional})</summary>` +
    `<form id=dq-copy method=post><input type=text name=name required><input type=email name=email required>` +
    `<p>commercial@ziontechgroup.com</p><button type=submit disabled>${copy}</button></form></details>`;
  return page(route).replace(/<form.*?<\/form>/, quiz + email);
}

test('accepts split anonymous results and deferred email copy across all six routes using only GET', () => {
  const fixture = fake((route) => response(splitPage(route)));
  return smoke(fixture.get).then((routes) => assert.deepEqual(fixture.paths, routes));
});

const contactControl = '<input type=email name=email required>';
const badSplit = [
  ['copy form missing', (html) => html.replace('id=dq-copy method', 'id=missing method'), /one separate email-copy form/],
  ['contact in the anonymous form', (html) => html.replace('<form method=post id=dq>', '<form method=post id=dq>' + contactControl), /only enabled radio/],
  ['contact owned from elsewhere', (html) => html.replace('</body>', '<input type=email name=extra form=dq></body>'), /ownership overrides/],
  ['required question removed', (html) => html.replace('<input type=radio name=industry required>', ''), /seven anonymous question groups/],
  ['required name changed to optional', (html) => html.replace('name=name required', 'name=name'), /enabled and required/],
  ['copy disclosure visible before results', (html) => html.replace('id=dq-copy-options hidden', 'id=dq-copy-options'), /starts hidden and closed/],
  ['copy disclosure starts open', (html) => html.replace('id=dq-copy-options hidden', 'id=dq-copy-options hidden open'), /starts hidden and closed/],
  ['copy opener absent', (html) => html.replace(/<summary>.*?<\/summary>/, ''), /one optional email-copy opener/],
  ['opener does not say optional', (html) => html.replace(' (opcional)', ''), /opener says optional/],
  ['copy form outside disclosure', (html) => html.replace('</summary>', '</summary></details>'), /separate questionnaire and copy disclosure/],
  ['primary button starts enabled', (html) => html.replace('<button type=submit disabled>', '<button type=submit>'), /starts disabled/],
  ['copy button starts enabled', (html) => html.replace('disabled>Solicitar', '>Solicitar'), /starts disabled/],
  ['native form action added', (html) => html.replace('id=dq-copy method=post', 'id=dq-copy method=post action=/send'), /native action overrides/],
  ['Commercial appears outside copy form only', (html) => html.replace('commercial@ziontechgroup.com', 'other@example.invalid'), /in the email-copy form/],
  ['copy button fake placeholder text', (html) => html.replace('>Solicitar cópia por e-mail</button>', '>Continuar</button>'), /separate email copy request/],
  ['questionnaire action also requests a copy', (html) => html.replace('>Ver recomendações</button>', '>Ver recomendações e solicitar cópia por e-mail</button>'), /local results only/],
];
for (const [name, change, expected] of badSplit) {
  test('rejects split Discovery when ' + name, () => {
    const fixture = fake((route) => response(change(splitPage(route))));
    return assert.rejects(smoke(fixture.get), expected).then(() => assert.deepEqual(fixture.paths, ['/discovery/']));
  });
}
