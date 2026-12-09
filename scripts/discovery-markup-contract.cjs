'use strict';
// Shared read-only checks for authored pages, assembled artifacts and GET-only smoke tests.
const assert = require('node:assert/strict');
const routes = {pt:'/discovery/', en:'/en/discovery/', es:'/es/discovery/', fr:'/fr/discovery/', de:'/de/discovery/'};
const endpoint = 'https://discovery-api.ziontechgroup.com/v1/discovery';
const sitekey = '0x4AAAAAAGmwhIfI2wdrk5VT';
const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)].map(m => [m[1], m[3]]));
function validateMarkup(html, locale) {
  assert(Object.hasOwn(routes, locale), 'Unsupported Discovery locale');
  const lang = locale === 'pt' ? 'pt-BR' : locale;
  assert.equal(attributes(html.match(/<html\b[^>]*>/i)?.[0] || '').lang, lang, 'Discovery language');
  const forms = [...html.matchAll(/<form\b[^>]*>/gi)];
  assert.equal(forms.length, 1, 'Exactly one questionnaire');
  assert.equal(attributes(forms[0][0]).id, 'dq', 'Reviewed questionnaire target');
  assert.equal(attributes(forms[0][0]).method, 'post', 'Never expose participant details in a GET URL');
  assert.equal((html.match(/\bid=["']dq-results["']/g) || []).length, 1, 'One result region');
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => attributes(m[0]));
  const canonical = links.filter(a => a.rel === 'canonical');
  assert.equal(canonical.length, 1, 'One canonical URL');
  assert.equal(canonical[0].href, 'https://ziontechgroup.com' + routes[locale], 'Canonical locale route');
  for (const [language, route] of Object.entries(routes)) {
    assert.equal(links.filter(a => a.rel === 'alternate' && a.hreflang === (language === 'pt' ? 'pt-BR' : language) && a.href === 'https://ziontechgroup.com' + route).length, 1, 'Reciprocal language route: ' + language);
  }
  const widgets = [...html.matchAll(/<[^>]+\bdata-sitekey=["'][^>]+>/gi)].map(m => attributes(m[0]));
  assert.equal(widgets.length, 1, 'One real security challenge');
  assert.equal(widgets[0]['data-sitekey'], sitekey, 'Provisioned site key');
  assert.equal(widgets[0]['data-action'], 'discovery', 'Challenge action');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.filter(m => attributes(m[1]).src === 'https://challenges.cloudflare.com/turnstile/v0/api.js').length, 1, 'Real Turnstile loader');
  const applications = scripts.map(m => m[2]).filter(s => s.includes('var MAP='));
  assert.equal(applications.length, 1, 'One reviewed questionnaire application');
  assert.equal((applications[0].match(/\.addEventListener\(['"]submit['"]/g) || []).length, 1, 'One submit handler');
  assert(applications[0].includes(endpoint), 'Transactional endpoint');
  assert(!/formsubmit\.co|\/assets\/js\/discovery-delivery\.js|data-discovery-parity|carlos@ziontechgroup\.com/i.test(html), 'No incompatible handler or additional recipient');
  const schemas = scripts.filter(m => attributes(m[1]).type === 'application/ld+json').map(m => JSON.parse(m[2]));
  const service = schemas.find(s => s['@type'] === 'Service' && s.url === 'https://ziontechgroup.com' + routes[locale]);
  assert(service, 'Discovery structured data');
  assert.equal(String(service.offers?.price), '0', 'Discovery remains free');
  assert.equal(service.offers?.url, service.url, 'Free offer leads to its questionnaire');
  return applications[0];
}
module.exports = {validateMarkup, routes, endpoint};
