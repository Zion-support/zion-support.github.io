import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import previewPage from './preview-page.mjs';
import { createHandler } from './worker.mjs';
import { buildSummary, PORTUGUESE_ANSWERS } from './report.mjs';

test('preview displays all 28 public Portuguese answer labels from the report lookup', () => {
  const choices = [...previewPage.matchAll(/<select name="([^"]+)" required>([\s\S]*?)<\/select>/g)]
    .flatMap((select) => [...select[2].matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g)]
      .map((option) => [select[1], option[1], option[2]]));
  const expected = Object.entries(PORTUGUESE_ANSWERS)
    .flatMap(([field, { values }]) => Object.entries(values).map(([value, label]) => [field, value, label]));
  assert.equal(choices.length, 28);
  assert.deepEqual(choices, expected);
});

test('the Worker report lookup matches all 28 options in the public Portuguese questionnaire source', () => {
  const publicPage = readFileSync(new URL('../../public/discovery/index.html', import.meta.url), 'utf8');
  const form = publicPage.match(/<form\b[^>]*\bid="dq"[^>]*>([\s\S]*?)<\/form>/)?.[1];
  assert.ok(form, 'public Portuguese questionnaire exists');
  const publicChoices = [...form.matchAll(/<label><input type="radio" name="([^"]+)" value="([^"]+)"[^>]*>([^<]+)<\/label>/g)]
    .map((choice) => [choice[1], choice[2], choice[3].trim()]);
  const reportChoices = Object.entries(PORTUGUESE_ANSWERS)
    .flatMap(([field, { values }]) => Object.entries(values).map(([value, label]) => [field, value, label]));
  assert.equal(publicChoices.length, 28);
  assert.deepEqual(publicChoices, reportChoices);
});

const requestId = '874466f4-71da-4cf6-86a3-a26c5aee2d2f';
const source = [...previewPage.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).find((script) => script.includes('var submissions=new Map()'));

function fixture(mode = 'accepted', sendRequest) {
  const nodes = new Map();
  const calls = [];
  const answers = { name: 'Synthetic QA', email: 'synthetic@ziontechgroup.com', industry: 'finance', challenge: 'costs', size: '1-10', speed: 'days', aiuse: 'none', outcome: 'save-time', deploy: 'saas', 'cf-turnstile-response': 'synthetic-token' };
  const button = { disabled: true };
  let handler, release;
  let valid = true;
  let resets = 0;
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { hidden: true, textContent: '', href: '', attrs: {},
      querySelector() { return button; }, reportValidity() { return valid; },
      setAttribute(name, value) { this.attrs[name] = value; },
      addEventListener(event, callback) { handler = callback; },
    });
    return nodes.get(id);
  }
  vm.runInNewContext(source, {
    document: { getElementById: node },
    FormData: class { get(name) { return answers[name]; } },
    crypto: { randomUUID() { return requestId; } },
    AbortSignal,
    window: { turnstile: { reset() { resets++; } } },
    fetch: async (url, options) => {
      calls.push({ url, options, data: JSON.parse(options.body) });
      if (sendRequest) return sendRequest(url, options);
      if (mode === 'offline') throw new Error('offline');
      const response = { status: mode === 'rejected' ? 403 : mode === 'unknown' ? 502 : 202,
        async json() { return mode === 'rejected' ? { success: false, status: 'rejected', code: 'challenge_failed' } : mode === 'unknown' ? { success: null, status: 'unknown', requestId } : { success: true, status: 'accepted', requestId }; },
      };
      return mode === 'pending' ? new Promise((resolve) => { release = () => resolve(response); }) : response;
    },
  });
  return { answers, calls, button, node, submit: () => handler({ preventDefault() {} }), release: () => release(), setValid(value) { valid = value; }, resets: () => resets };
}

test('preview contains a real widget, no automatic native submit and no remote report dependency', () => {
  assert.ok(source);
  assert.match(previewPage, /<form id="dq" method="post">/);
  assert.match(previewPage, /<button type="submit" disabled>/);
  assert.match(previewPage, /https:\/\/challenges.cloudflare.com\/turnstile\/v0\/api.js/);
  assert.match(previewPage, /data-action="discovery"/);
  assert.match(previewPage, /noindex,nofollow/);
  assert.ok(!previewPage.includes('formsubmit.co'));
});

test('preview sends the strict contract and renders/downloads the same server-owned report', async () => {
  const f = fixture();
  assert.equal(f.button.disabled, false);
  await f.submit();
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, '/v1/discovery');
  const payload = f.calls[0].data;
  assert.equal(Object.keys(payload).length, 12);
  assert.equal(payload.requestId, requestId);
  assert.equal(payload.turnstileToken, 'synthetic-token');
  assert.equal(payload.locale, 'pt');
  assert.ok(!Object.hasOwn(payload, 'results'));
  const report = buildSummary(payload);
  assert.equal(f.node('summary').textContent, report);
  assert.equal(decodeURIComponent(f.node('download').href.split(',')[1]), report);
  assert.match(f.node('status').textContent, /aceita pelo serviço/);
  assert.match(f.node('status').textContent, /ainda precisa ser confirmada/);
  await f.submit();
  assert.equal(f.calls.length, 1);
  assert.match(f.node('status').textContent, /Reenvio automático bloqueado/);
});

test('preview and Worker distinguish all intended recipients from provider acceptance and inbox delivery', async (t) => {
  t.mock.method(console, 'info', () => {});
  t.mock.method(console, 'warn', () => {});
  const origin = 'https://discovery-api.ziontechgroup.com';
  const limit = { limit: async () => ({ success: true }) };
  const env = { DELIVERY_MODE: 'internal_qa',
    RESEND_API_KEY: 'mock-provider-key', TURNSTILE_SECRET_KEY: 'mock-challenge-key',
    IP_LIMITER: limit, EMAIL_LIMITER: limit, GLOBAL_LIMITER: limit };

  for (const scenario of ['accepted', 'challenge-rejected', 'provider-unknown']) {
    const providerCalls = [];
    const receipts = [];
    const handle = createHandler(async (url, init) => {
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return Response.json({ success: scenario !== 'challenge-rejected', hostname: 'discovery-api.ziontechgroup.com', action: 'discovery' });
      }
      assert.equal(url, 'https://api.resend.com/emails');
      providerCalls.push(JSON.parse(init.body));
      return scenario === 'provider-unknown' ? new Response(null, { status: 503 })
        : Response.json({ id: '148aa0fb-1317-4ced-ae5e-1e6bb4f02116' });
    });
    const f = fixture('accepted', async (path, init) => {
      const response = await handle(new Request(origin + path, { ...init, headers: {
        ...init.headers, Origin: origin, 'CF-Connecting-IP': '192.0.2.10',
      } }), env);
      receipts.push({ http: response.status, body: await response.clone().json() });
      return response;
    });
    await f.submit();
    const status = f.node('status').textContent;
    assert.equal(decodeURIComponent(f.node('download').href.split(',')[1]), f.node('summary').textContent);
    if (scenario === 'challenge-rejected') {
      assert.equal(providerCalls.length, 0);
      assert.deepEqual(receipts, [{ http: 403, body: { success: false, status: 'rejected', code: 'challenge_failed' } }]);
      assert.match(status, /recusada antes do envio/);
      continue;
    }
    assert.equal(providerCalls.length, 1);
    assert.deepEqual(providerCalls[0].to, ['synthetic@ziontechgroup.com']);
    assert.deepEqual(providerCalls[0].cc, ['commercial@ziontechgroup.com', 'sdm@ziontechgroup.com']);
    assert.ok(providerCalls[0].text.includes(f.node('summary').textContent));
    if (scenario === 'accepted') {
      assert.deepEqual(receipts, [{ http: 202, body: { success: true, status: 'accepted', requestId } }]);
      assert.match(status, /entrega em todas as caixas destinatárias ainda precisa ser confirmada/);
    } else {
      assert.deepEqual(receipts, [{ http: 502, body: { success: null, status: 'unknown', code: 'delivery_unconfirmed', requestId } }]);
      assert.match(status, /Não foi possível confirmar a aceitação/);
    }
    await f.submit();
    assert.equal(providerCalls.length, 1, 'no second provider request after acceptance or uncertainty');
  }
});

test('missing challenge preserves recommendations and download without sending', async () => {
  const f = fixture();
  f.answers['cf-turnstile-response'] = '';
  await f.submit();
  assert.equal(f.calls.length, 0);
  assert.equal(f.node('results').hidden, false);
  assert.ok(f.node('download').href.startsWith('data:text/plain;charset=utf-8,'));
  assert.match(f.node('status').textContent, /Conclua a verificação/);
});

test('pending, offline and uncertain responses keep the local report and prevent another automatic send', async () => {
  for (const mode of ['pending', 'offline', 'unknown']) {
    const f = fixture(mode);
    const operation = f.submit();
    assert.ok(f.node('download').href.includes('DISCOVERY%20GRATUITO%20DE%20IA'));
    if (mode === 'pending') {
      assert.equal(f.button.disabled, true);
      await f.submit();
      assert.equal(f.calls.length, 1);
      f.release();
    }
    await operation;
    await f.submit();
    assert.equal(f.calls.length, 1);
    if (mode !== 'pending') assert.match(f.node('status').textContent, /Não foi possível confirmar/);
    assert.equal(f.button.disabled, false);
  }
});

test('an explicit pre-send rejection permits a later user retry, and invalid forms never send', async () => {
  const f = fixture('rejected');
  await f.submit();
  assert.match(f.node('status').textContent, /recusada antes do envio/);
  assert.equal(f.resets(), 1);
  await f.submit();
  assert.equal(f.calls.length, 2);
  const invalid = fixture();
  invalid.setValid(false);
  await invalid.submit();
  assert.equal(invalid.calls.length, 0);
});


test('preview discloses both Zion copy mailboxes and still avoids an inbox-delivery promise', () => {
  assert.match(previewPage, /commercial@ziontechgroup.com e sdm@ziontechgroup.com em cópia/);
  assert.match(previewPage, /a você, ao Commercial e ao SDM da Zion/);
  assert.match(previewPage, /A entrega em todas as caixas destinatárias ainda precisa ser confirmada/);
});
