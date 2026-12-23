'use strict';

const assert = require('node:assert/strict');

const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { constants: http } = require('node:http2');

const ORIGIN = 'https://ziontechgroup.com';
const REQUEST_TIMEOUT_MS = 15_000;
const REDIRECT_STATUSES = [
  http.HTTP_STATUS_MOVED_PERMANENTLY, http.HTTP_STATUS_FOUND, http.HTTP_STATUS_SEE_OTHER,
  http.HTTP_STATUS_TEMPORARY_REDIRECT, http.HTTP_STATUS_PERMANENT_REDIRECT,
];
const MODES = ['detect', 'legacy', 'split'];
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
const QUESTIONS = ['aiuse', 'challenge', 'deploy', 'industry', 'outcome', 'size', 'speed'];
const LOCAL_RESULTS = new Map([
  ['pt-br', /^ver recomendações$/iu], ['en', /^see recommendations$/iu],
  ['es', /^ver recomendaciones$/iu], ['fr', /^voir les recommandations$/iu],
  ['de', /^empfehlungen anzeigen$/iu],
]);
const OPTIONAL_COPY = new Map([
  ['pt-br', /\(opcional\)$/iu], ['en', /\(optional\)$/iu], ['es', /\(opcional\)$/iu],
  ['fr', /\(facultatif\)$/iu], ['de', /\(optional\)$/iu],
]);

function inspectSplit(parsed, questionnaire, copy, page) {
  const [route, lang, , , requestsEmail] = page;
  assert.deepEqual(parsed.resultsMarkers, [{ tag: 'div', hidden: true, tabindex: '-1', outsideForm: true }],
    route + ': exactly one initially hidden, focusable anonymous results marker outside both forms');
  const [details] = parsed.copyDetails;
  assert.equal(parsed.copyDetails.length, 1, route + ': one optional email-copy disclosure');
  assert.ok(details.hidden && !details.open, route + ': optional email copy starts hidden and closed');
  assert.equal(details.summaries.length, 1, route + ': one optional email-copy opener');
  assert.match(details.summaries[0], requestsEmail, route + ': localized email-copy opener');
  assert.match(details.summaries[0], OPTIONAL_COPY.get(lang), route + ': email-copy opener says optional');
  assert.ok(!questionnaire.copy_details && copy.copy_details, route + ': separate questionnaire and copy disclosure');
  assert.deepEqual(parsed.explicitOwners, [], route + ': no explicit form ownership overrides');

  for (const form of [questionnaire, copy]) {
    assert.ok(!form.nested && !form.action_override, route + ': no nested forms or native action overrides');
    assert.equal(form.method, 'post', route + ': form markup');
    assert.equal(form.actions.length, 1, route + ': one action per form');
    const [action] = form.actions;
    assert.ok(action.disabled && action.explicit_submit && !action.override, route + ': form action starts disabled without override');
  }
  assert.match(questionnaire.actions[0].label, LOCAL_RESULTS.get(lang), route + ': questionnaire action shows local results only');
  const questions = questionnaire.controls;
  assert.ok(questions.every((control) => control.tag === 'input' && control.type === 'radio' && !control.disabled),
    route + ': anonymous questionnaire contains only enabled radio choices');
  assert.deepEqual([...new Set(questions.map((control) => control.name))].sort(), QUESTIONS,
    route + ': seven anonymous question groups only');
  assert.deepEqual([...new Set(questions.filter((control) => control.required).map((control) => control.name))].sort(),
    QUESTIONS, route + ': seven required question groups');

  assert.match(copy.actions[0].label, requestsEmail, route + ': separate email copy request');
  assert.ok(copy.controls.every((control) => control.tag === 'input' && control.required && !control.disabled),
    route + ': email copy fields must be enabled and required');
  assert.deepEqual(copy.controls.map((control) => control.name + ':' + control.type).sort(), ['email:email', 'name:text'],
    route + ': email-copy form owns the name and email fields');
  assert.ok(copy.commercial, route + ': Commercial mailbox disclosure in the email-copy form');
}

function inspectHtml(raw, page, expectedMode) {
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

  const questionnaires = parsed.forms.filter(({ id }) => id === 'dq');
  const copies = parsed.forms.filter(({ id }) => id === 'dq-copy');
  assert.equal(questionnaires.length, 1, route + ': one Discovery questionnaire');
  const [form] = questionnaires;
  const mode = copies.length > 0 || parsed.copyDetails.length > 0 ? 'split' : 'legacy';
  if (expectedMode !== 'detect') {
    assert.equal(mode, expectedMode, route + ': expected ' + expectedMode + ' Discovery markup, received ' + mode);
  }
  if (mode === 'split') {
    assert.equal(copies.length, 1, route + ': one separate email-copy form');
    inspectSplit(parsed, form, copies[0], page);
  } else {
    assert.equal(form.method, 'post', route + ': questionnaire markup');
    assert.equal(form.actions.length, 1, route + ': one questionnaire action');
    assert.ok(form.actions[0].explicit_submit, route + ': one questionnaire action');
    assert.match(form.actions[0].label, requestsEmail, route + ': questionnaire offers an email copy request');
    if (expectedMode === 'legacy') {
      const contact = form.controls.filter((control) => ['name', 'email'].includes(control.name));
      assert.deepEqual(contact.map((control) => control.name + ':' + control.type).sort(), ['email:email', 'name:text'],
        route + ': combined legacy questionnaire owns the name and email markers');
      assert.ok(contact.every((control) => control.tag === 'input' && control.required && !control.disabled),
        route + ': combined legacy questionnaire contact inputs are enabled and required');
    }
  }
  assert.ok(parsed.commercial, route + ': Commercial mailbox disclosure');
  return mode;
}

async function readPage(route, fetchPage, origin) {
  let url = new URL(route, origin);
  for (let redirects = 0; redirects <= 2; redirects += 1) {
    let response;
    try {
      response = await fetchPage(url, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { [http.HTTP2_HEADER_ACCEPT]: 'text/html', [http.HTTP2_HEADER_CACHE_CONTROL]: 'no-cache' },
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(route + ': request failed: ' + detail, { cause: error });
    }
    if (REDIRECT_STATUSES.includes(response.status)) {
      const location = response.headers.get('location');
      assert.ok(location && redirects < 2, route + ': valid bounded redirect');
      const next = new URL(location, url);
      const allowed = route === '/pt/discovery/' && next.pathname === '/discovery/';
      assert.ok(allowed && next.origin === origin && !next.search && !next.hash && !next.username && !next.password,
        route + ': expected same-origin canonical redirect');
      url = next;
    } else {
      assert.equal(response.status, http.HTTP_STATUS_OK, route + ': HTTP status');
      assert.match(response.headers.get('content-type') ?? '', /^text\/html(?:;|$)/i, route + ': HTML response');
      return response.text();
    }
  }
  throw new Error(route + ': redirect limit reached');
}

async function smokeReport(fetchPage = globalThis.fetch, expectedMode = 'detect', baseUrl = ORIGIN) {
  assert.ok(MODES.includes(expectedMode), 'Unknown Discovery mode: ' + expectedMode);
  const origin = baseUrl === ORIGIN ? ORIGIN : loopbackOrigin(baseUrl);
  const report = [];
  for (const page of PAGES) {
    const [route] = page;
    const html = await readPage(route, fetchPage, origin).catch((error) => {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error('Discovery smoke failed: ' + detail, { cause: error });
    });
    const mode = inspectHtml(html, page, expectedMode);
    report.push({ route, mode });
  }
  return report;
}

function smoke(fetchPage = globalThis.fetch, expectedMode = 'detect', baseUrl = ORIGIN) {
  return smokeReport(fetchPage, expectedMode, baseUrl).then((report) => report.map(({ route }) => route));
}

function loopbackOrigin(input) {
  const message = 'Discovery --base-url must be a bare HTTP(S) loopback origin (127.0.0.1 or [::1]).';
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error(message);
  }
  assert.ok(['http:', 'https:'].includes(url.protocol) && ['127.0.0.1', '[::1]'].includes(url.hostname)
    && (input === url.origin || input === url.origin + '/'), message);
  return url.origin;
}

function parseArgs(args) {
  const modeFlags = args.filter((arg) => arg.startsWith('--expect='));
  const baseFlags = args.filter((arg) => arg.startsWith('--base-url='));
  const usage = 'Usage: node scripts/test-discovery-live.cjs [--expect=legacy|--expect=split] [--base-url=http://127.0.0.1:PORT]';
  assert.ok(modeFlags.length + baseFlags.length === args.length && modeFlags.length <= 1 && baseFlags.length <= 1, usage);
  const [modeFlag] = modeFlags;
  assert.ok(!modeFlag || ['--expect=legacy', '--expect=split'].includes(modeFlag), usage);
  const [baseFlag] = baseFlags;
  return {
    expectedMode: modeFlag ? modeFlag.slice('--expect='.length) : 'detect',
    baseUrl: baseFlag ? loopbackOrigin(baseFlag.slice('--base-url='.length)) : ORIGIN,
  };
}

function parseMode(args) {
  return parseArgs(args).expectedMode;
}

function runCli(args = process.argv.slice(2)) {
  return Promise.resolve().then(() => parseArgs(args)).then(({ expectedMode, baseUrl }) =>
    smokeReport(globalThis.fetch, expectedMode, baseUrl).then((report) => {
      const summary = 'PASS: ' + report.length + ' Discovery routes in five languages; GET-only; expected=' + expectedMode + '; origin=' + baseUrl + '.';
      const modes = report.map(({ route, mode }) => route + ' ' + mode);
      const scope = 'No form submission, delivery-provider request or inbox validation was performed.';
      process.stdout.write([summary, ...modes, scope, ''].join('\n'));
    }));
}

if (require.main === module) {
  runCli().catch((error) => {
    console.error('Discovery publication smoke failed: ' + error.message);
    process.exitCode = 1;
  });
}

module.exports = { smoke, smokeReport, parseMode, parseArgs };
