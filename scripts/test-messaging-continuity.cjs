'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const route = 'services/api-integration-enterprise/index.html';
const sourceRoot = path.join(__dirname, '../public');

function sectionFrom(html) {
  assert.match(html, /<link rel="canonical" href="https:\/\/ziontechgroup\.com\/services\/api-integration-enterprise\/"/);
  const sections = [...html.matchAll(/<section id="messaging-continuity-discovery" lang="en">([\s\S]*?)<\/section>/g)];
  assert.equal(sections.length, 1, 'Single existing-page Discovery section');
  const section = sections[0][1];
  for (const expected of [
    'Messaging Continuity Discovery', 'ActiveMQ 5.18', 'March 15, 2027',
    'RabbitMQ 3.13', 'June 15, 2027', 'lose network access',
    'quoted separately', 'href="/en/discovery/"',
    'href="https://docs.aws.amazon.com/amazon-mq/latest/developer-guide/activemq-version-management.html"',
    'href="https://docs.aws.amazon.com/amazon-mq/latest/developer-guide/rabbitmq-313-end-of-support.html"'
  ]) {
    assert.ok(section.includes(expected), expected);
  }
  assert.equal((section.match(/href="\/en\/discovery\/"/g) || []).length, 1);
  assert.doesNotMatch(section, /buy\.stripe\.com|<form\b|zero downtime/i);
  return section;
}

if (require.main === module) {
  const source = sectionFrom(fs.readFileSync(path.join(sourceRoot, route), 'utf8'));
  if (process.argv[2]) {
    const outputRoot = path.resolve(process.argv[2]);
    assert.equal(sectionFrom(fs.readFileSync(path.join(outputRoot, route), 'utf8')), source,
      'Final artifact must retain the source section');
    const discovery = fs.readFileSync(path.join(outputRoot, 'en/discovery/index.html'), 'utf8');
    assert.match(discovery, /Free online AI &amp; IT Discovery|Free online AI & IT Discovery/);
    assert.match(discovery, /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/ziontechgroup\.com\/en\/discovery\/["']/);
  }
  process.stdout.write('Messaging Continuity Discovery source' + (process.argv[2] ? ' and final artifact' : '') + ' verified\n');
}

module.exports = {sectionFrom};
