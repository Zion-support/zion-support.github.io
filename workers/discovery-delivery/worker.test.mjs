import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, validateInput, emailPayload } from './worker.mjs';
import { QUESTIONS, LOCALES, buildSummary, recommendedResources } from './report.mjs';

const requestId = '874466f4-71da-4cf6-86a3-a26c5aee2d2f';
const messageId = '148aa0fb-1317-4ced-ae5e-1e6bb4f02116';
const input = () => ({ name: 'Synthetic Visitor', email: 'qa@example.test', locale: 'pt', requestId, turnstileToken: 'synthetic-token', industry: 'finance', challenge: 'costs', size: '1-10', speed: 'days', aiuse: 'none', outcome: 'save-time', deploy: 'saas' });
function fixture(options = {}) {
  const calls = [];
  const limits = { ip: [], email: [], global: [] };
  const binding = (name) => ({ async limit({ key }) { limits[name].push(key); if (options.limitThrows === name) throw new Error('synthetic failure'); return { success: options.block !== name }; } });
  const env = { DELIVERY_MODE: 'public', RESEND_API_KEY: 'synthetic-resend-secret', TURNSTILE_SECRET_KEY: 'synthetic-turnstile-secret', TURNSTILE_SITE_KEY: 'synthetic-public-sitekey', IP_LIMITER: binding('ip'), EMAIL_LIMITER: binding('email'), GLOBAL_LIMITER: binding('global'), ...options.env };
  const handle = createHandler(async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    if (url.includes('/siteverify')) {
      if (options.challengeThrows) throw new Error('synthetic private challenge error');
      if (options.challengeBody !== undefined) return new Response(options.challengeBody, { status: options.challengeStatus || 200 });
      return Response.json(options.challenge || { success: true, hostname: 'ziontechgroup.com', action: 'discovery' }, { status: options.challengeStatus || 200 });
    }
    if (options.sendThrows) throw new Error('synthetic private provider error');
    if (options.sendBody !== undefined) return new Response(options.sendBody, { status: options.sendStatus || 200 });
    return Response.json(options.sendReceipt || { id: messageId }, { status: options.sendStatus || 200 });
  });
  async function send(body = input(), overrides = {}) {
    const method = overrides.method || 'POST';
    const request = new Request('https://discovery-api.ziontechgroup.com' + (overrides.path || '/v1/discovery'), {
      method, headers: { Origin: 'https://ziontechgroup.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.10', ...overrides.headers },
      ...(['GET', 'HEAD', 'OPTIONS'].includes(method) ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
    const response = await handle(request, env);
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch { /* HTML and empty preflight are expected in dedicated tests. */ }
    return { response, text, json };
  }
  return { calls, limits, env, send, handle };
}

test('all recommendation combinations stay bounded, unique and owned by Zion', () => {
  for (const industry of QUESTIONS.industry) for (const challenge of QUESTIONS.challenge) for (const locale of Object.keys(LOCALES)) {
    const values = { ...input(), industry, challenge, locale };
    const resources = recommendedResources(industry, challenge);
    assert.ok(resources.length >= 2 && resources.length <= 4);
    assert.equal(new Set(resources.map((resource) => resource[1])).size, resources.length);
    const summary = buildSummary(values);
    for (const [, path] of resources) assert.ok(summary.includes('https://ziontechgroup.com' + path));
    if (locale === 'pt') {
      assert.match(summary, /^DISCOVERY GRATUITO DE IA\nNome: Synthetic Visitor\nE-mail: qa@example.test\nSetor: .+\nDesafio: .+/);
      assert.doesNotMatch(summary, /(?:^|\n)(?:Industry|Challenge): |:\s*undefined/);
    } else {
      for (const field of Object.keys(QUESTIONS)) assert.ok(summary.includes(values[field]));
      assert.match(summary, /Name: Synthetic Visitor\nEmail: qa@example.test/);
    }
  }
  assert.deepEqual(recommendedResources('finance', 'costs').map((resource) => resource[1]), ['/finops-consulting/', '/apps/cloud-cost-optimizer.html', '/roi-calculator/']);
});

test('Portuguese message uses visible answer labels while preserving transport codes and routing', () => {
  const parsed = validateInput({ ...input(), industry: 'field-service', challenge: 'sla',
    size: '101-1000', speed: 'quarter', aiuse: 'some', outcome: 'reduce-risk', deploy: 'onprem' });
  assert.deepEqual(parsed, { ...input(), industry: 'field-service', challenge: 'sla',
    size: '101-1000', speed: 'quarter', aiuse: 'some', outcome: 'reduce-risk', deploy: 'onprem' });
  const message = emailPayload(parsed);
  assert.deepEqual(message.text.split('\n').slice(0,12), [
    'DISCOVERY GRATUITO DE IA', 'Nome: Synthetic Visitor', 'E-mail: qa@example.test',
    'Setor: Field Service / MSP', 'Desafio: SLA / confiabilidade', 'Tamanho da empresa: 101–1.000',
    'Prazo para resultados: Neste trimestre', 'Uso de IA: Algumas',
    'Resultado prioritário: Reduzir risco', 'Implantação: On-prem / híbrido', '', 'Recursos recomendados:',
  ]);
  assert.match(message.text, new RegExp('(?:^|\\n)Referência: ' + requestId + '(?:\\n|$)'));
  assert.deepEqual(message.to, ['qa@example.test']);
  assert.deepEqual(message.cc, ['commercial@ziontechgroup.com', 'sdm@ziontechgroup.com']);
  assert.equal(message.reply_to, 'commercial@ziontechgroup.com');
  assert.equal(message.from, 'Zion Tech Group <noreply@ziontechgroup.com>');
  assert.equal(message.subject, LOCALES.pt.subject);
  assert.match(emailPayload({ ...parsed, locale: 'en' }).text, /Industry: field-service\nChallenge: sla/);
});

test('normalizes ordinary contact details and fixes message recipients, sender, subject and replies', () => {
  const parsed = validateInput({ ...input(), name: '  João D’Ávila  ', email: '  QA@Example.test  ' });
  assert.equal(parsed.name, 'João D’Ávila');
  assert.equal(parsed.email, 'qa@example.test');
  const message = emailPayload(parsed);
  assert.deepEqual(message.to, ['qa@example.test']);
  assert.deepEqual(message.cc, ['commercial@ziontechgroup.com', 'sdm@ziontechgroup.com']);
  assert.equal(message.reply_to, 'commercial@ziontechgroup.com');
  assert.equal(message.from, 'Zion Tech Group <noreply@ziontechgroup.com>');
  assert.equal(message.subject, LOCALES.pt.subject);
  assert.ok(message.text.includes(buildSummary(parsed)));
  assert.ok(!JSON.stringify(message).includes('synthetic-token'));
  assert.deepEqual(emailPayload({ ...parsed, email: 'commercial@ziontechgroup.com' }).to, ['commercial@ziontechgroup.com']);
  assert.deepEqual(emailPayload({ ...parsed, email: 'commercial@ziontechgroup.com' }).cc, ['sdm@ziontechgroup.com']);
});

test('valid request verifies Turnstile before sending one fixed To+CC message', async (t) => {
  const logs = [];
  t.mock.method(console, 'info', (value) => logs.push(value));
  const f = fixture();
  const { response, json } = await f.send();
  assert.equal(response.status, 202);
  assert.deepEqual(json, { success: true, status: 'accepted', requestId });
  assert.equal(f.calls.length, 2);
  assert.equal(f.calls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.deepEqual(f.calls[0].body, { secret: f.env.TURNSTILE_SECRET_KEY, response: 'synthetic-token', remoteip: '192.0.2.10' });
  assert.equal(f.calls[1].url, 'https://api.resend.com/emails');
  assert.deepEqual(f.calls[1].body, emailPayload(input()));
  assert.equal(f.calls[1].init.headers['Idempotency-Key'], 'zion-discovery/v1/' + requestId);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://ziontechgroup.com');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.match(f.limits.ip[0], /^[0-9a-f]{64}$/);
  assert.match(f.limits.email[0], /^[0-9a-f]{64}$/);
  assert.equal(f.limits.global[0], 'discovery-email');
  assert.deepEqual(logs.map((line) => JSON.parse(line)), [
    { event: 'discovery_accepted', requestId, providerMessageId: messageId, recipients: 3 },
  ]);
  for (const secret of ['qa@example.test', 'Synthetic Visitor', '192.0.2.10', 'synthetic-resend-secret', 'synthetic-turnstile-secret', 'synthetic-token']) assert.ok(!logs.join('').includes(secret));
});

test('Commercial as participant keeps the SDM copy without duplicating Commercial', async (t) => {
  const commercial = 'commercial@ziontechgroup.com';
  const logs = [];
  t.mock.method(console, 'info', (value) => logs.push(value));
  const f = fixture();
  const { response, json } = await f.send({ ...input(), email: commercial });
  assert.equal(response.status, 202);
  assert.deepEqual(json, { success: true, status: 'accepted', requestId });
  const sends = f.calls.filter((call) => call.url === 'https://api.resend.com/emails');
  assert.equal(sends.length, 1);
  assert.deepEqual(sends[0].body.to, [commercial]);
  assert.deepEqual(sends[0].body.cc, ['sdm@ziontechgroup.com']);
  assert.deepEqual(logs.map((line) => JSON.parse(line)), [
    { event: 'discovery_accepted', requestId, providerMessageId: messageId, recipients: 2 },
  ]);
});

test('retry with a fresh challenge preserves the exact provider idempotency key and email body', async (t) => {
  t.mock.method(console, 'info', () => {});
  const f = fixture();
  await f.send();
  await f.send({ ...input(), turnstileToken: 'fresh-synthetic-token' });
  const sends = f.calls.filter((call) => call.url === 'https://api.resend.com/emails');
  assert.equal(sends.length, 2);
  assert.equal(sends[0].init.headers['Idempotency-Key'], sends[1].init.headers['Idempotency-Key']);
  assert.deepEqual(sends[0].body, sends[1].body);
  // Provider-enforced idempotency is verified here at the boundary. This test
  // does not falsely claim a mocked provider delivered or deduplicated mail.
});

test('unknown fields, header injection, malformed addresses, enums and metadata never reach a provider', async () => {
  const attacks = [
    null, [], {}, { ...input(), _cc: 'attacker@example.test' }, { ...input(), results: 'https://attacker.example/' },
    { ...input(), subject: 'arbitrary' }, { ...input(), name: 'Name\r\nBcc: attacker@example.test' },
    { ...input(), name: '<script>alert(1)</script>' }, { ...input(), name: 'a'.repeat(121) },
    ...['x@y.test,z@y.test', 'x@y.test;z@y.test', 'Name <x@y.test>', 'x@y.test\r\nBcc:a@b.test', '.x@y.test', 'x..x@y.test', 'x.@y.test', 'x@-y.test', 'x@localhost'].map((email) => ({ ...input(), email })),
    ...Object.keys(QUESTIONS).map((field) => ({ ...input(), [field]: 'untrusted' })),
    { ...input(), locale: '__proto__' }, { ...input(), requestId: 'not-a-uuid' },
    { ...input(), turnstileToken: '' }, { ...input(), turnstileToken: 'a'.repeat(2049) }, { ...input(), turnstileToken: 'token\nvalue' },
  ];
  for (const attack of attacks) {
    const f = fixture();
    const { response, json } = await f.send(attack);
    assert.equal(response.status, 400, JSON.stringify(attack));
    assert.equal(json.success, false);
    assert.equal(f.calls.length, 0);
  }
});

test('oversized streams, malformed JSON and content types are rejected before validation calls', async () => {
  for (const [body, headers, status] of [
    ['a'.repeat(8193), {}, 413], ['{invalid}', {}, 400],
    [input(), { 'Content-Length': '9000' }, 413], [input(), { 'Content-Type': 'text/plain' }, 415],
  ]) {
    const f = fixture();
    const result = await f.send(body, { headers });
    assert.equal(result.response.status, status);
    assert.equal(f.calls.length, 0);
  }
});

test('a stalled body and stalled cancellation cannot extend the read deadline indefinitely', { timeout: 6500 }, async () => {
  const f = fixture();
  let canceled = false;
  const stream = new ReadableStream({ cancel() { canceled = true; return new Promise(() => {}); } });
  const request = new Request('https://discovery-api.ziontechgroup.com/v1/discovery', {
    method: 'POST', duplex: 'half', body: stream,
    headers: { Origin: 'https://ziontechgroup.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.10' },
  });
  const response = await f.handle(request, f.env);
  assert.equal(response.status, 408);
  assert.equal((await response.json()).code, 'body_timeout');
  assert.equal(canceled, true);
  assert.equal(f.calls.length, 0);
});

test('CORS permits only the documented origins and required headers', async () => {
  const f = fixture();
  for (const origin of ['null', 'https://attacker.example', 'https://ziontechgroup.com.attacker.example', 'http://ziontechgroup.com']) {
    const { response } = await f.send(input(), { headers: { Origin: origin } });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  }
  const ok = await f.send(null, { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,accept' } });
  assert.equal(ok.response.status, 204);
  assert.equal(ok.response.headers.get('Access-Control-Allow-Methods'), 'POST');
  assert.equal(ok.response.headers.get('Access-Control-Allow-Credentials'), null);
  assert.equal((await f.send(null, { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization' } })).response.status, 403);
  assert.equal((await f.send(null, { method: 'GET' })).response.status, 405);
  assert.equal((await f.send(input(), { path: '/v1/discovery?email=private' })).response.status, 404);
  assert.equal(f.calls.length, 0);
});

test('missing secrets, disabled mode and missing rate bindings fail closed', async () => {
  for (const env of [{ RESEND_API_KEY: '' }, { TURNSTILE_SECRET_KEY: '' }, { DELIVERY_MODE: 'disabled' }, { IP_LIMITER: undefined }, { EMAIL_LIMITER: undefined }, { GLOBAL_LIMITER: undefined }]) {
    const f = fixture({ env });
    assert.equal((await f.send()).response.status, 503);
    assert.equal(f.calls.length, 0);
  }
});

test('IP/recipient/global limits all block before email, and limiter errors fail closed', async (t) => {
  t.mock.method(console, 'warn', () => {});
  for (const block of ['ip', 'email', 'global']) {
    const f = fixture({ block });
    const { response } = await f.send();
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('Retry-After'), '60');
    assert.ok(!f.calls.some((call) => call.url.includes('api.resend.com')));
  }
  for (const limitThrows of ['ip', 'email', 'global']) {
    const f = fixture({ limitThrows });
    assert.equal((await f.send()).response.status, 503);
    assert.ok(!f.calls.some((call) => call.url.includes('api.resend.com')));
  }
});

test('Turnstile must succeed for the exact request hostname and discovery action', async (t) => {
  t.mock.method(console, 'warn', () => {});
  for (const challenge of [
    { success: false }, { success: 'true', hostname: 'ziontechgroup.com', action: 'discovery' },
    { success: true, hostname: 'attacker.example', action: 'discovery' },
    { success: true, hostname: 'discovery-api.ziontechgroup.com', action: 'discovery' },
    { success: true, hostname: 'ziontechgroup.com', action: 'other' },
  ]) {
    const f = fixture({ challenge });
    assert.equal((await f.send()).response.status, 403);
    assert.equal(f.calls.length, 1);
    assert.equal(f.limits.email.length, 0);
    assert.equal(f.limits.global.length, 0);
  }
  for (const options of [{ challengeThrows: true }, { challengeStatus: 503 }, { challengeBody: '<html>private upstream diagnostic</html>' }]) {
    const f = fixture(options);
    const result = await f.send();
    assert.equal(result.response.status, 503);
    assert.equal(result.json.success, false);
    assert.equal(f.calls.length, 1);
    assert.ok(!result.text.includes('private'));
  }
});

test('Resend failure, timeout, malformed success and conflict are unknown, never accepted or retried', async (t) => {
  t.mock.method(console, 'warn', () => {});
  for (const options of [
    { sendThrows: true }, { sendStatus: 500 }, { sendStatus: 409 }, { sendStatus: 429 },
    { sendBody: 'private invalid json' }, { sendReceipt: {} }, { sendReceipt: { id: 'attacker supplied text' } },
  ]) {
    const f = fixture(options);
    const { response, json, text } = await f.send();
    assert.equal(response.status, 502);
    assert.deepEqual(json, { success: null, status: 'unknown', code: 'delivery_unconfirmed', requestId });
    assert.equal(f.calls.length, 2, 'exactly one send attempt');
    assert.ok(!text.includes('private'));
  }
});

test('internal QA rejects external recipients and serves only a protected noindex preview', async (t) => {
  t.mock.method(console, 'info', () => {});
  const f = fixture({ env: { DELIVERY_MODE: 'internal_qa' }, challenge: { success: true, hostname: 'discovery-api.ziontechgroup.com', action: 'discovery' } });
  assert.equal((await f.send()).response.status, 403);
  assert.equal(f.calls.length, 0);
  const own = await f.send({ ...input(), email: 'synthetic@ziontechgroup.com' }, { headers: { Origin: 'https://discovery-api.ziontechgroup.com' } });
  assert.equal(own.response.status, 202);
  const preview = await f.send(null, { method: 'GET', path: '/preview/discovery/' });
  assert.equal(preview.response.status, 200);
  assert.equal(preview.response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.match(preview.response.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.match(preview.text, /data-action="discovery"/);
  assert.ok(!preview.text.includes('__NONCE__'));
  assert.ok(!preview.text.includes('__TURNSTILE_SITE_KEY__'));
  assert.ok(!preview.text.includes('synthetic-resend-secret'));
  const publicOnly = fixture();
  assert.equal((await publicOnly.send(null, { method: 'GET', path: '/preview/discovery/' })).response.status, 404);
});


test('Commercial and SDM copies are unique for every locale and participant mailbox', () => {
  for (const locale of Object.keys(LOCALES)) for (const email of ['qa@example.test', ' COMMERCIAL@ZIONTECHGROUP.COM ', ' SDM@ZIONTECHGROUP.COM ']) {
    const parsed = validateInput({ ...input(), locale, email });
    const payload = emailPayload(parsed);
    const copies = ['commercial@ziontechgroup.com', 'sdm@ziontechgroup.com'].filter((address) => address !== parsed.email);
    assert.deepEqual(payload.to, [parsed.email]);
    assert.deepEqual(payload.cc, copies);
    const recipients = [...payload.to, ...payload.cc];
    assert.equal(new Set(recipients).size, recipients.length);
    assert.equal(payload.reply_to, 'commercial@ziontechgroup.com');
    assert.equal(Object.hasOwn(payload, 'bcc'), false);
  }
});

test('SDM participant produces one mock provider request with Commercial CC and correct count', async (t) => {
  const logs = [];
  t.mock.method(console, 'info', (value) => logs.push(JSON.parse(value)));
  const f = fixture();
  const result = await f.send({ ...input(), email: ' SDM@ZIONTECHGROUP.COM ' });
  assert.equal(result.response.status, 202);
  const sends = f.calls.filter((call) => call.url === 'https://api.resend.com/emails');
  assert.equal(sends.length, 1);
  assert.deepEqual(sends[0].body.to, ['sdm@ziontechgroup.com']);
  assert.deepEqual(sends[0].body.cc, ['commercial@ziontechgroup.com']);
  assert.equal(sends[0].init.headers['Idempotency-Key'], 'zion-discovery/v1/' + requestId);
  assert.deepEqual(logs, [{ event: 'discovery_accepted', requestId, providerMessageId: messageId, recipients: 2 }]);
});
