import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { selectValue } from '../public/assets/js/pilot-exercises/json-pointer.mjs'
import { compareCompletions } from '../public/assets/js/pilot-exercises/site-conversion.mjs'
import { nextReply } from '../public/assets/js/pilot-exercises/support-dialogue.mjs'

const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8')
const guides = JSON.parse(read('content/service-pilot-guides.json'))

test('published pages and links reflect the guide content', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('scripts/render-service-pilot-guides.mjs', root)), '--check'])
  const index = read('public/apps/pilot-guides/index.html')
  assert.match(read('public/apps/index.html'), /href="\/apps\/pilot-guides\/"/)
  for (const [route, guide] of Object.entries(guides)) {
    assert.ok(index.includes(`href="/${route}/"`))
    const html = read(`public/${route}/index.html`)
    assert.ok(html.includes(`rel="canonical" href="https://ziontechgroup.com/${route}/"`))
    assert.ok(html.includes(`href="/${guide.related}/"`))
    assert.ok(html.includes('href="/en/discovery/#dq"'))
  }
})

test('JSON pointers handle root, arrays and escaped field names', () => {
  assert.equal(selectValue('null', ''), null)
  assert.equal(selectValue('{"a/b":{"~":[false]}}', '/a~1b/~0/0'), false)
  assert.equal(selectValue('{"":0}', '/'), 0)
  assert.throws(() => selectValue('[1]', '/length'))
  assert.throws(() => selectValue('[1]', '/01'))
  assert.throws(() => selectValue('{}', '/~3'))
  assert.throws(() => selectValue('null', '/0'))
  assert.throws(() => selectValue('{}', '/toString'))
})

test('conversation prompts and conversion scenarios reflect changed inputs', () => {
  assert.match(nextReply('visit', 'partial'), /duration/)
  assert.match(nextReply('part', 'partial'), /quantity/)
  const sampleVisits = 200
  const baselineCompletionRate = 30
  const improvedCompletionRate = 36
  const zeroTrafficProposedRate = 50
  assert.deepEqual(compareCompletions(sampleVisits, baselineCompletionRate, improvedCompletionRate), { current: 60, proposed: 72, change: 12 })
  assert.deepEqual(compareCompletions(sampleVisits, baselineCompletionRate, 0), { current: 60, proposed: 0, change: -60 })
  assert.deepEqual(compareCompletions(0, 10, zeroTrafficProposedRate), { current: 0, proposed: 0, change: 0 })
})
