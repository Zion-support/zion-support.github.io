// Run from the repository root: node scripts/test-blog-jsonld-cohort.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const slugs = [
  "ai-data-lakehouse-pipelines-pay-vs-consulte",
  "ai-revenue-operations-pay-vs-consulte",
  "cloud-security-posture-pay-vs-consulte",
  "devops-pipeline-automation-pay-vs-consulte",
  "employee-onboarding-platform-pay-vs-consulte",
  "invoice-automation-ai-pay-vs-consulte",
  "it-cloud-migration-pay-vs-consulte",
  "it-service-desk-automation-pay-vs-consulte",
  "it-vcio-service-pay-vs-consulte",
  "itil-service-desk-pay-vs-consulte",
  "kubernetes-cost-optimizer-pay-vs-consulte",
  "multi-cloud-cost-optimizer-pay-vs-consulte",
  "privileged-access-management-pay-vs-consulte",
  "rpa-vs-autonomous-ai-agents-pilot",
  "ai-model-cost-governor-pay-vs-consulte",
  "co-managed-it-vs-msp",
  "discovery-vs-starter-zion",
  "enterprise-ai-agent-risk-checklist",
  "it-api-management-pay-vs-consulte",
  "pay-vs-consulte-ai-automation"
];

for (const slug of slugs) {
  const file = path.join('public', 'blog', slug, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(blocks.length > 0, file + ': missing JSON-LD');
  for (const [ , payload ] of blocks) {
    assert.doesNotThrow(() => JSON.parse(payload), file + ': invalid JSON-LD');
  }
}
console.log('JSON-LD: ' + slugs.length + '/' + slugs.length + ' public blog pages parse');
