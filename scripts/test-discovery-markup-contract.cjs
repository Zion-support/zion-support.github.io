'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {validateMarkup} = require('./discovery-markup-contract.cjs');
const root = path.resolve(__dirname, '../public');
const canonical = fs.readFileSync(path.join(root, 'discovery/index.html'), 'utf8');
test('six maintained routes have the reviewed static contract', () => {
  validateMarkup(canonical, 'pt');
  for (const locale of ['en','pt','es','fr','de']) validateMarkup(fs.readFileSync(path.join(root, locale, 'discovery/index.html'), 'utf8'), locale);
  assert.equal(fs.readFileSync(path.resolve(__dirname, '../discovery/index.html'), 'utf8'), canonical, 'Root mirror preserves the reviewed page');
});
const mutations = {
  'wrong language': h => h.replace('lang="pt-BR"', 'lang="en"'),
  'duplicate questionnaire': h => h.replace('</body>', '<form id="dq" method="post"></form></body>'),
  'unknown questionnaire': h => h.replace('id="dq"', 'id="dform"'),
  'unsafe native GET': h => h.replace('id="dq" method="post"', 'id="dq" method="get"'),
  'duplicate result region': h => h.replace('</body>', '<div id="dq-results"></div></body>'),
  'wrong canonical': h => h.replace('rel="canonical" href="https://ziontechgroup.com/discovery/"', 'rel="canonical" href="https://ziontechgroup.com/plans/"'),
  'missing English alternate': h => h.replace('hreflang="en"', 'hreflang="zz"'),
  'test challenge key': h => h.replace('0x4AAAAAAGmwhIfI2wdrk5VT', '1x00000000000000000000AA'),
  'wrong challenge action': h => h.replace('data-action="discovery"', 'data-action="other"'),
  'missing security loader': h => h.replace('https://challenges.cloudflare.com/turnstile/v0/api.js', '/unrelated.js'),
  'wrong endpoint': h => h.replace('https://discovery-api.ziontechgroup.com/v1/discovery', 'https://example.test/collect'),
  'duplicate legacy handler': h => h.replace('</body>', '<script src="/assets/js/discovery-delivery.js"></script></body>'),
  'extra recipient': h => h.replace('</body>', '<a href="mailto:carlos@ziontechgroup.com">Contact</a></body>'),
  'nonzero Discovery offer': h => h.replace(/"price"\s*:\s*"0"/, '"price":"99"')
};
for (const [name, mutate] of Object.entries(mutations)) test('reject ' + name, () => {
  const changed = mutate(canonical);
  assert.notEqual(changed, canonical, 'Negative control must change the actual source');
  assert.throws(() => validateMarkup(changed, 'pt'));
});

test('read-only destination smoke test targets the current recommendation map', () => {
  const routes = require('./test-discovery-recommendation-routes.cjs').collectRoutes(canonical);
  assert.equal(routes.length, 15);
  assert(routes.includes('/finops-consulting/'));
  assert(routes.includes('/zion-app-network/field-visit-handoff-2026.html'));
});
