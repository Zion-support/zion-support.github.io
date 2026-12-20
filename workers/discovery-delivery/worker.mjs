import { QUESTIONS, LOCALES, buildSummary } from './report.mjs';
import previewPage from './preview-page.mjs';

const COMMERCIAL = 'commercial@ziontechgroup.com';
const SDM = 'sdm@ziontechgroup.com';
const INTERNAL_COPIES = [COMMERCIAL, SDM];
const ORIGINS = new Set(['https://ziontechgroup.com', 'https://www.ziontechgroup.com', 'https://discovery-api.ziontechgroup.com']);
const HOSTNAMES = new Set(['ziontechgroup.com', 'www.ziontechgroup.com', 'discovery-api.ziontechgroup.com']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PROVIDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEYS = [...Object.keys(QUESTIONS), 'name', 'email', 'locale', 'requestId', 'turnstileToken'];
const MAX_BYTES = 8192;

class RequestError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

// Both request and provider response bodies have a byte cap and a read deadline.
async function boundedJson(body, limit = MAX_BYTES) {
  if (!body) throw new RequestError('invalid_json');
  const reader = body.getReader();
  let timer;
  try {
    return await Promise.race([
      (async () => {
        const chunks = [];
        let size = 0;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > limit) throw new RequestError('body_too_large', 413);
          chunks.push(value);
        }
        const data = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
        try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)); }
        catch { throw new RequestError('invalid_json'); }
      })(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new RequestError('body_timeout', 408)), 5000); }),
    ]);
  } finally {
    clearTimeout(timer);
    // A peer-controlled stream may never settle cancellation. Cleanup must not
    // reopen an unbounded wait after the five-second read deadline.
    let cleanupTimer;
    await Promise.race([
      reader.cancel().catch(() => {}),
      new Promise((resolve) => { cleanupTimer = setTimeout(resolve, 25); }),
    ]);
    clearTimeout(cleanupTimer);
  }
}

export function validateInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== KEYS.length || KEYS.some((key) => typeof value[key] !== 'string') ||
      Object.keys(value).some((key) => !KEYS.includes(key))) throw new RequestError('invalid_fields');
  for (const [field, options] of Object.entries(QUESTIONS)) {
    if (!options.includes(value[field])) throw new RequestError('invalid_answer');
  }
  if (!Object.hasOwn(LOCALES, value.locale) || !UUID.test(value.requestId)) throw new RequestError('invalid_metadata');
  const name = value.name.trim();
  const email = value.email.trim().toLowerCase();
  // Only one ordinary email address. Header syntax, lists, control characters and
  // arbitrary report/recipient/subject parameters are never accepted.
  if (!/^[\p{L}\p{M}\p{N} .’'()-]{1,120}$/u.test(name)) throw new RequestError('invalid_name');
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(email) ||
      email.startsWith('.') || email.includes('..') || email.includes('.@')) throw new RequestError('invalid_email');
  if (!value.turnstileToken || value.turnstileToken.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(value.turnstileToken)) throw new RequestError('invalid_challenge');
  return { ...value, name, email, requestId: value.requestId.toLowerCase() };
}

export function emailPayload(input) {
  const copy = LOCALES[input.locale];
  return {
    from: 'Zion Tech Group <noreply@ziontechgroup.com>',
    to: [input.email],
    cc: INTERNAL_COPIES.filter((address) => address !== input.email),
    reply_to: COMMERCIAL,
    subject: copy.subject,
    text: buildSummary(input) + '\n\n' + (input.locale === 'pt' ? 'Referência: ' : 'Reference: ') + input.requestId + '\n\n' + copy.note + '\n\nZion Tech Group\nhttps://ziontechgroup.com/discovery/\n' + COMMERCIAL,
    tags: [{ name: 'flow', value: 'free-discovery-v1' }, { name: 'request_id', value: input.requestId }],
  };
}

function configured(env) {
  return ['internal_qa', 'public'].includes(env.DELIVERY_MODE) && Boolean(env.RESEND_API_KEY) && Boolean(env.TURNSTILE_SECRET_KEY) &&
    ['IP_LIMITER', 'EMAIL_LIMITER', 'GLOBAL_LIMITER'].every((name) => typeof env[name]?.limit === 'function');
}

function headers(origin) {
  return {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer', Vary: 'Origin',
    ...(ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
  };
}

function result(origin, status, data, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers(origin), ...extraHeaders } });
}

async function hash(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
    (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function limited(binding, key) {
  const outcome = await binding.limit({ key });
  return outcome?.success !== true;
}

// Injection is for offline tests only; production always uses the Workers fetch.
export function createHandler(upstreamFetch = fetch) {
  return async function handle(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const reject = (status, code, extra = {}) => result(origin, status, { success: false, status: 'rejected', code }, extra);
    if (request.method === 'GET' && url.pathname === '/health') {
      return result(null, 200, { service: 'zion-discovery-delivery', configured: configured(env), mode: env.DELIVERY_MODE || 'disabled', version: env.VERSION_METADATA?.id || 'local' });
    }
    if (request.method === 'GET' && url.pathname === '/preview/discovery/' && env.DELIVERY_MODE === 'internal_qa') {
      if (!configured(env) || !/^[A-Za-z0-9_-]{10,100}$/.test(env.TURNSTILE_SITE_KEY || '')) return reject(503, 'not_configured');
      const nonce = crypto.randomUUID();
      const page = previewPage.replaceAll('__TURNSTILE_SITE_KEY__', env.TURNSTILE_SITE_KEY).replaceAll('__NONCE__', nonce);
      return new Response(page, { headers: {
        ...headers(null), 'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce + "' https://challenges.cloudflare.com; style-src 'unsafe-inline'; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      } });
    }
    if (url.pathname !== '/v1/discovery' || url.search) return reject(404, 'not_found');
    if (!ORIGINS.has(origin)) return reject(403, 'origin_not_allowed');
    if (request.method === 'OPTIONS') {
      const requestedHeaders = (request.headers.get('Access-Control-Request-Headers') || '').toLowerCase().split(',').map((part) => part.trim()).filter(Boolean);
      if (request.headers.get('Access-Control-Request-Method') !== 'POST' || requestedHeaders.some((name) => !['content-type', 'accept'].includes(name))) return reject(403, 'preflight_not_allowed');
      return new Response(null, { status: 204, headers: { ...headers(origin), 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Accept', 'Access-Control-Max-Age': '600' } });
    }
    if (request.method !== 'POST') return reject(405, 'method_not_allowed', { Allow: 'POST, OPTIONS' });
    if (!configured(env)) return reject(503, 'not_configured');
    if ((request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase() !== 'application/json') return reject(415, 'json_required');
    const declaredLength = request.headers.get('Content-Length');
    if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > MAX_BYTES)) return reject(413, 'body_too_large');
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip) return reject(503, 'edge_identity_unavailable');
    let input;
    let sending = false;
    let readingInput = true;
    try {
      if (await limited(env.IP_LIMITER, await hash('ip:' + ip))) return reject(429, 'rate_limited', { 'Retry-After': '60' });
      input = validateInput(await boundedJson(request.body));
      readingInput = false;
      if (env.DELIVERY_MODE === 'internal_qa' && !input.email.endsWith('@ziontechgroup.com')) return reject(403, 'internal_qa_only');
      const verification = await upstreamFetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(7000),
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: input.turnstileToken, remoteip: ip }),
      });
      if (!verification.ok) return reject(503, 'challenge_unavailable');
      const challenge = await boundedJson(verification.body);
      if (challenge.success !== true || !HOSTNAMES.has(challenge.hostname) || challenge.hostname !== new URL(origin).hostname || challenge.action !== 'discovery') return reject(403, 'challenge_failed');
      // Only validated visitors spend the recipient/global email budget.
      if (await limited(env.EMAIL_LIMITER, await hash('recipient:' + input.email)) || await limited(env.GLOBAL_LIMITER, 'discovery-email')) return reject(429, 'rate_limited', { 'Retry-After': '60' });
      sending = true;
      const provider = await upstreamFetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(9000),
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'zion-discovery/v1/' + input.requestId },
        body: JSON.stringify(emailPayload(input)),
      });
      // A provider error can follow an accepted send. Never promise that retrying
      // with a new ID is safe, and never expose the provider's response body.
      if (!provider.ok) return result(origin, 502, { success: null, status: 'unknown', code: 'delivery_unconfirmed', requestId: input.requestId });
      const accepted = await boundedJson(provider.body);
      if (!PROVIDER_ID.test(accepted?.id || '')) return result(origin, 502, { success: null, status: 'unknown', code: 'delivery_unconfirmed', requestId: input.requestId });
      console.info(JSON.stringify({ event: 'discovery_accepted', requestId: input.requestId, providerMessageId: accepted.id, recipients: new Set([input.email, ...INTERNAL_COPIES]).size }));
      return result(origin, 202, { success: true, status: 'accepted', requestId: input.requestId });
    } catch (error) {
      if (readingInput && error instanceof RequestError) return reject(error.status, error.code);
      // Logs contain only a bounded event code, never names, addresses, answers,
      // Turnstile tokens, provider errors, or secrets.
      console.warn(JSON.stringify({ event: sending ? 'discovery_delivery_unconfirmed' : 'discovery_unavailable', ...(input ? { requestId: input.requestId } : {}) }));
      if (sending) return result(origin, 502, { success: null, status: 'unknown', code: 'delivery_unconfirmed', requestId: input.requestId });
      return reject(503, 'temporarily_unavailable');
    }
  };
}

export default { fetch: createHandler() };
