'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');

process.env.TZ = 'UTC';
const sourcePath = path.resolve(__dirname, '../../tools/cron-expression-parser/cron.ts');
const compiled = typescript.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  compilerOptions: { module: typescript.ModuleKind.CommonJS, target: typescript.ScriptTarget.ES2022 },
});
const context = { exports: {} };
vm.runInNewContext(compiled.outputText, context, { filename: sourcePath });
const { parseCron, matchesCron, getNextRuns, humanizeCron, describeCronField } = context.exports;

function parsed(expression) {
  const result = parseCron(expression);
  assert.equal(result.valid, true, result.error);
  return result;
}

function next(expression, start, count = 1) {
  return Array.from(getNextRuns(parsed(expression).fields, new Date(start), count), date => date.toISOString());
}

test('rejects partial numbers, reversed ranges, empty list items and zero steps', () => {
  const invalid = [
    '1x 0 * * *', '1.5 0 * * *', '1/2 0 * * *', '0,,1 0 * * *',
    '*/0 0 * * *', '0-10/0 0 * * *', '5-1 0 * * *',
    '0 0 31-1 * *', '0 0 * 13 *', '0 0 * * 8',
    '0 0 * * 7-0', '0 0 * * MON', '0 0 * *', '0 0 * * * *',
    '9007199254740992 0 * * *', '*/9007199254740992 0 * * *',
  ];
  for (const expression of invalid) {
    const result = parseCron(expression);
    assert.equal(result.valid, false, expression);
    assert.ok(result.error, expression);
  }
});

test('normalizes whitespace while preserving all five fields', () => {
  const result = parsed(' \t*  * * * *\n');
  assert.equal(result.expression, '* * * * *');
  assert.equal(humanizeCron(result), 'Every minute');
});

test('Sunday zero and seven produce the same next date', () => {
  const start = '2026-01-05T00:00:00.000Z';
  const expected = ['2026-01-11T00:00:00.000Z'];
  assert.deepEqual(next('0 0 * * 0', start), expected);
  assert.deepEqual(next('0 0 * * 7', start), expected);
  assert.equal(describeCronField(parsed('0 0 * * 7').fields[4]), 'Sunday');
});

test('lists expand each range and step instead of only their first number', () => {
  assert.deepEqual(next('1-3,10-14/2 * * * *', '2026-01-05T00:00:00.000Z', 6), [
    '2026-01-05T00:01:00.000Z', '2026-01-05T00:02:00.000Z', '2026-01-05T00:03:00.000Z',
    '2026-01-05T00:10:00.000Z', '2026-01-05T00:12:00.000Z', '2026-01-05T00:14:00.000Z',
  ]);
});

test('wildcard steps begin at the minimum of month and day fields', () => {
  assert.deepEqual(next('0 0 1 */2 *', '2026-01-01T00:00:00.000Z'), ['2026-03-01T00:00:00.000Z']);
  assert.deepEqual(next('0 0 */2 * *', '2026-01-01T00:00:00.000Z'), ['2026-01-03T00:00:00.000Z']);
});

test('restricted month-day and weekday use OR, as in the documented cron example', () => {
  const cron = parsed('30 4 1,15 * 5');
  assert.equal(matchesCron(cron.fields, new Date('2026-01-01T04:30:00Z')), true);
  assert.equal(matchesCron(cron.fields, new Date('2026-01-02T04:30:00Z')), true);
  assert.equal(matchesCron(cron.fields, new Date('2026-01-15T04:30:00Z')), true);
  assert.equal(matchesCron(cron.fields, new Date('2026-01-03T04:30:00Z')), false);
  assert.match(humanizeCron(cron), /\) or \(/);
});

test('a day field beginning with a wildcard uses AND, including wildcard steps', () => {
  assert.deepEqual(next('0 0 */2 * 1', '2026-01-05T00:00:00.000Z'), ['2026-01-19T00:00:00.000Z']);
  const cron = parsed('0 0 * * 1-5');
  assert.equal(matchesCron(cron.fields, new Date('2026-01-03T00:00:00Z')), false);
  assert.equal(matchesCron(cron.fields, new Date('2026-01-05T00:00:00Z')), true);
});

test('range steps start at the lower range bound and stop at its upper bound', () => {
  assert.deepEqual(next('5-10/2 0 * * *', '2026-01-05T00:00:00.000Z', 3), [
    '2026-01-05T00:05:00.000Z', '2026-01-05T00:07:00.000Z', '2026-01-05T00:09:00.000Z',
  ]);
});

test('previews start strictly after now, at a whole minute', () => {
  assert.deepEqual(next('* * * * *', '2026-01-05T00:00:45.123Z', 2), [
    '2026-01-05T00:01:00.000Z', '2026-01-05T00:02:00.000Z',
  ]);
  assert.deepEqual(next('* * * * *', '2026-01-05T00:00:00.000Z'), ['2026-01-05T00:01:00.000Z']);
});

test('leap day is found within the preview horizon and impossible dates have no match', () => {
  assert.deepEqual(next('0 0 29 2 *', '2027-03-01T00:00:00.000Z'), ['2028-02-29T00:00:00.000Z']);
  assert.deepEqual(next('0 0 31 2 *', '2026-01-01T00:00:00.000Z'), []);
});

test('preserves the standard daily, hourly and weekday presets', () => {
  assert.deepEqual(next('0 * * * *', '2026-01-05T10:05:00.000Z'), ['2026-01-05T11:00:00.000Z']);
  assert.deepEqual(next('0 9 * * *', '2026-01-05T10:05:00.000Z'), ['2026-01-06T09:00:00.000Z']);
  assert.deepEqual(next('0 9 * * 1-5', '2026-01-02T10:05:00.000Z'), ['2026-01-05T09:00:00.000Z']);
  assert.equal(humanizeCron(parsed('0 9 * * *')), 'Daily at 09:00');
});

test('invalid preview arguments cannot produce a fabricated run', () => {
  const fields = parsed('* * * * *').fields;
  assert.equal(getNextRuns(fields, new Date('invalid')).length, 0);
  assert.equal(getNextRuns(fields, new Date('2026-01-01T00:00:00Z'), 0).length, 0);
  assert.equal(getNextRuns(fields, new Date('2026-01-01T00:00:00Z'), NaN).length, 0);
});
