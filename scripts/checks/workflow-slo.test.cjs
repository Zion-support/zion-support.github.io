'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { config, githubClient, collect, summarize, percentile95, main } = require('../../automation/ai-workflow-slo-monitor.cjs');
const millisecondsPerSecond = 1000;
const searchResultCap = 1000;
const completedOffsetSeconds = 61;
const expectedFailureRate = 0.15;
const expectedP95Minutes = 19;
const secondWorkflowId = 11;
const observedNameLength = 512;
const displayNameLimit = 500;
const observedElapsedSeconds = 548;
const paginatedRunCount = 1250;
const secondPageFirstId = 101;
const changedSecondPageId = 102;
const now = new Date('2026-11-24T10:00:00Z');
const env = { 'GITHUB_REPOSITORY': 'example/project', 'SLO_BRANCH': 'main' };
const cfg = config(env, now);
const timestamp = seconds => new Date(seconds * millisecondsPerSecond).toISOString().replace('.000Z', 'Z');
function run(id, patch = {}) {
  const created = cfg.start + id;
  return { id, 'workflow_id': 10, name: 'Check', 'head_branch': 'main', 'created_at': timestamp(created), 'run_started_at': timestamp(created + 1), 'updated_at': timestamp(created + completedOffsetSeconds), status: 'completed', conclusion: 'success', ...patch };
}
function api(runs, calls = []) {
  return (start, end, page) => {
    calls.push({ start, end, page });
    const selected = runs.filter(r => Date.parse(r.created_at) / millisecondsPerSecond >= start && Date.parse(r.created_at) / millisecondsPerSecond <= end).sort((a, b) => b.id - a.id);
    return Promise.resolve({ 'total_count': Math.min(searchResultCap, selected.length), 'workflow_runs': selected.slice((page - 1) * 100, page * 100) });
  };
}
function temp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zion-slo-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function report(root) { return JSON.parse(fs.readFileSync(path.join(root, 'automation/reports/workflow-slo-latest.json'), 'utf8')); }

test('calculates failure rates, nearest-rank p95 and inclusive thresholds from measured runs', async () => {
  const runs = Array.from({ length: 20 }, (value, i) => run(i + 1, { conclusion: i < 3 ? 'failure' : 'success', 'updated_at': timestamp(cfg.start + i + 2 + (i + 1) * 60) }));
  const summary = summarize({ ...cfg, p95Minutes: expectedP95Minutes }, await collect(cfg, api(runs)).catch(assert.fail));
  assert.equal(summary.workflows[0].failureRate, expectedFailureRate);
  assert.equal(summary.workflows[0].p95Minutes, expectedP95Minutes);
  assert.deepEqual(summary.flagged[0].reasons, ['failure_rate', 'elapsed_p95']);
  assert.equal(percentile95([]), null);
  assert.equal(percentile95([6, 2, 1, 3, 4]), 6);
});

test('counts excluded and active outcomes separately and does not alert on insufficient samples', async () => {
  const runs = [run(1, { conclusion: 'failure' }), run(2, { conclusion: 'cancelled' }), run(3, { conclusion: 'skipped' }), run(4, { conclusion: 'neutral' }), run(5, { status: 'queued', conclusion: null }), run(6, { status: 'in_progress', conclusion: null })];
  const summary = summarize(cfg, await collect(cfg, api(runs)).catch(assert.fail));
  assert.deepEqual(summary.totals, { observedRuns: 6, eligibleRuns: 1, failedRuns: 1, activeRuns: 2, excludedRuns: 3 });
  assert.equal(summary.workflows[0].failureRate, 1);
  assert.deepEqual(summary.flagged, []);
  assert.equal(summary.recoveryEligible, false);
});

test('keeps different workflow IDs distinct even when their names match', async () => {
  const runs = [...Array.from({ length: 5 }, (value, i) => run(i + 1)), ...Array.from({ length: 5 }, (value, i) => run(i + 6, { 'workflow_id': secondWorkflowId, conclusion: 'failure' }))];
  const summary = summarize(cfg, await collect(cfg, api(runs)).catch(assert.fail));
  assert.equal(summary.workflows.length, 2);
  assert.equal(summary.flagged.length, 1);
  assert.equal(summary.flagged[0].workflowId, secondWorkflowId);
});

test('accepts the observed Dependabot run and bounds only its display label', async t => {
  // Actual API response fields: https://github.com/Zion-support/zion-support.github.io/actions/runs/45374839508
  const observed = {
    "id": 45374839508,
    "workflow_id": 165744176,
    "name": "go_modules in /go/pkg/mod/github.com/!hyaxia/blogwatcher@v0.0.3, /go/pkg/mod/github.com/!puerkito!bio/goquery@v1.10.3, /go/pkg/mod/github.com/99designs/keyring@v1.2.2, /go/pkg/mod/github.com/andybalholm/cascadia@v1.3.3, /go/pkg/mod/github.com/spf13/afero@v1.11.0, /go/pkg/mod/github.com/spf13/viper@v1.19.0, /go/pkg/mod/github.com/steipete/blucli@v0.1.3, /go/pkg/mod/golang.org/x/net@v0.39.0, /go/pkg/mod/golang.org/x/net@v0.48.0 for github.com/dvsekhvalnov/jose2go, github.com/dvsekhvalnov/jose2go, github.co...",
    "path": "dynamic/dependabot/dependabot-updates",
    "status": "completed",
    "conclusion": "success",
    "created_at": "2026-11-24T10:26:37Z",
    "run_started_at": "2026-11-24T10:26:37Z",
    "updated_at": "2026-11-24T10:35:45Z",
    "head_branch": "main",
    "html_url": "https://github.com/Zion-support/zion-support.github.io/actions/runs/45374839508"
  };
  const root = temp(t);
  const observedNow = new Date('2026-11-24T11:13:27.683Z');
  assert.equal(observed.name.length, observedNameLength);
  assert.equal(await main({ root, env, now: observedNow, client: api([observed]) }).catch(assert.fail), 0);
  const result = report(root);
  assert.equal(result.complete, true);
  assert.equal(result.totals.observedRuns, 1);
  assert.equal(result.totals.eligibleRuns, 1);
  assert.equal(result.workflows[0].workflowId, observed.workflow_id);
  assert.equal(result.workflows[0].name, observed.name.slice(0, displayNameLimit));
  assert.equal(result.workflows[0].nameTruncated, true);
  assert.equal(result.workflows[0].totalRuns, 1);
  assert.equal(result.workflows[0].failedRuns, 0);
  assert.equal(result.workflows[0].p95Minutes, observedElapsedSeconds / 60);
  assert.equal(result.recoveryEligible, false, 'one valid run still cannot certify recovery');
});

test('display label limits do not merge distinct workflows or change measured outcomes', () => {
  const prefix = 'x'.repeat(displayNameLimit);
  const summary = summarize(cfg, { requests: 1, runs: [
    run(1, { 'workflow_id': 10, name: prefix + 'A' }),
    run(2, { 'workflow_id': secondWorkflowId, name: prefix + 'B', conclusion: 'failure' }),
  ] });
  assert.equal(summary.workflows.length, 2);
  assert.deepEqual(summary.workflows.map(w => w.name), [prefix, prefix]);
  assert.deepEqual(summary.workflows.map(w => w.nameTruncated), [true, true]);
  assert.deepEqual(summary.workflows.map(w => w.failedRuns), [0, 1]);
  const normalized = summarize(cfg, { requests: 1, runs: [run(1, { name: '  Build\ncheck\u0000  ' })] });
  assert.equal(normalized.workflows[0].name, 'Build check');
  assert.equal(normalized.workflows[0].nameTruncated, false);
});

test('invalid workflow identities still fail closed and produce no metrics', async t => {
  for (const patch of [
    { 'workflow_id': 0 }, { 'workflow_id': -1 }, { 'workflow_id': '10' },
    { 'workflow_id': Number.MAX_SAFE_INTEGER + 1 },
    { name: null }, { name: 12 }, { name: '' }, { name: ' \n ' },
    { name: '\u0000\u001f\u007f' },
  ]) {
    assert.throws(() => summarize(cfg, { runs: [run(1, patch)], requests: 1 }), /invalid_workflow_identity/);
  }
  const root = temp(t);
  assert.equal(await main({ root, env, now, client: api([run(1, { 'workflow_id': 0, name: 'x'.repeat(observedNameLength) })]) }).catch(assert.fail), 1);
  const result = report(root);
  assert.equal(result.complete, false);
  assert.equal(result.recoveryEligible, false);
  assert.equal(result.totals, null);
  assert.equal(result.workflows, null);
  assert.equal(result.flagged, null);
  assert.deepEqual(result.errors, [{ code: 'invalid_workflow_identity' }]);
});

test('mixed healthy and under-sampled workflows cannot certify recovery', async () => {
  const healthy = Array.from({ length: 5 }, (value, i) => run(i + 1));
  const sparse = run(6, { 'workflow_id': secondWorkflowId, conclusion: 'failure' });
  const summary = summarize(cfg, await collect(cfg, api([...healthy, sparse])).catch(assert.fail));
  assert.equal(summary.eligibleWorkflows, 1);
  assert.deepEqual(summary.flagged, []);
  assert.equal(summary.recoveryEligible, false);
  const alert = summarize(cfg, await collect(cfg, api([...healthy.map(r => ({ ...r, conclusion: 'failure' })), sparse])).catch(assert.fail));
  assert.equal(alert.recoveryEligible, false);
  assert.equal(alert.flagged.length, 1, 'under-sampling must not suppress a different eligible regression');
});

test('splits capped searches into disjoint windows and reads every page exactly once', async () => {
  const runs = Array.from({ length: paginatedRunCount }, (value, i) => run(i + 1));
  const calls = [];
  const sample = await collect(cfg, api(runs, calls)).catch(assert.fail);
  assert.equal(sample.runs.length, paginatedRunCount);
  assert.equal(new Set(sample.runs.map(r => r.id)).size, paginatedRunCount);
  assert.ok(calls.some(c => c.page > 1));
  assert.ok(calls.some(c => c.start > cfg.start));
  assert.equal(sample.requests, calls.length);
});

test('split children must reconcile the parent lower bound and visible run identities', async () => {
  const parent = Array.from({ length: 100 }, (value, i) => run(i + 1));
  await assert.rejects(collect(cfg, (start, end) => {
    if (start === cfg.start && end === cfg.end) {
      return Promise.resolve({ 'total_count': searchResultCap, 'workflow_runs': parent });
    }
    return Promise.resolve({ 'total_count': start === cfg.start ? 5 : 0, 'workflow_runs': start === cfg.start ? parent.slice(0, 5) : [] });
  }), /incomplete_split_window/).catch(assert.fail);
  const replacements = Array.from({ length: searchResultCap }, (value, i) => run(i + secondPageFirstId));
  const childApi = api(replacements);
  await assert.rejects(collect(cfg, (start, end, page) => {
    if (start === cfg.start && end === cfg.end) {
      return Promise.resolve({ 'total_count': searchResultCap, 'workflow_runs': parent });
    }
    return Promise.resolve(childApi(start, end, page));
  }), /incomplete_split_window/).catch(assert.fail);
});

test('rejects truncated, changing and duplicate pagination instead of measuring partial samples', async () => {
  await assert.rejects(collect(cfg, () => Promise.resolve(({ 'total_count': 2, 'workflow_runs': [run(1)] }))), /incomplete_page/).catch(assert.fail);
  await assert.rejects(collect(cfg, () => Promise.resolve(({ 'total_count': 2, 'workflow_runs': [run(1), run(1)] }))), /invalid_or_duplicate_run/).catch(assert.fail);
  const firstPage = Array.from({ length: 100 }, (value, i) => run(i + 1));
  await assert.rejects(collect(cfg, (start, end, page) => Promise.resolve(({ 'total_count': page === 1 ? secondPageFirstId : changedSecondPageId, 'workflow_runs': page === 1 ? firstPage : [run(secondPageFirstId), run(changedSecondPageId)] }))), /pagination_changed/).catch(assert.fail);
});

test('fails at search and request bounds without silently omitting runs', async () => {
  await assert.rejects(collect({ ...cfg, start: cfg.end }, () => Promise.resolve(({ 'total_count': searchResultCap, 'workflow_runs': [] }))), /unsplittable_search_limit/).catch(assert.fail);
  await assert.rejects(collect({ ...cfg, maxRequests: 1 }, api(Array.from({ length: secondPageFirstId }, (value, i) => run(i + 1)))), /collection_limit_reached/).catch(assert.fail);
});

test('rejects wrong branches, invalid timestamps, unknown states and malformed API data', async () => {
  await assert.rejects(collect(cfg, () => Promise.resolve(({ 'total_count': 1, 'workflow_runs': [run(1, { 'head_branch': 'another' })] }))), /invalid_or_duplicate_run/).catch(assert.fail);
  await assert.rejects(collect(cfg, () => Promise.resolve(({ 'total_count': '1', 'workflow_runs': [run(1)] }))), /invalid_github_response/).catch(assert.fail);
  assert.throws(() => summarize(cfg, { runs: [run(1, { 'updated_at': 'invalid' })], requests: 1 }), /invalid_run_timestamps/);
  assert.throws(() => summarize(cfg, { runs: [run(1, { conclusion: null })], requests: 1 }), /unknown_run_conclusion/);
  assert.throws(() => summarize(cfg, { runs: [run(1, { status: 'unexpected' })], requests: 1 }), /unknown_run_status/);
});

test('validates configuration and requires authentication for production collection', () => {
  for (const patch of [{ 'GITHUB_REPOSITORY': 'evil.test/../../' }, { 'SLO_LOOKBACK_DAYS': 'NaN' }, { 'SLO_FAILURE_RATE_ALERT': '1.2' }, { 'SLO_MIN_RUNS_FOR_ALERT': '0' }, { 'SLO_BRANCH': 'main\ninjected' }]) {
    assert.throws(() => config({ ...env, ...patch }, now), /invalid_/);
  }
  assert.throws(() => githubClient(cfg, ''), /missing_github_token/);
});

test('GitHub client only GETs the fixed API and bounds response processing', async () => {
  let observed;
  const client = githubClient(cfg, 'secret-sentinel', (url, options) => {
    observed = { url, options };
    return Promise.resolve({ ok: true, json: () => Promise.resolve(({ 'total_count': 0, 'workflow_runs': [] })) });
  });
  await client(cfg.start, cfg.end, 2).catch(assert.fail);
  const url = new URL(observed.url);
  assert.equal(url.origin, 'https://api.github.com');
  assert.equal(url.searchParams.get('page'), '2');
  assert.equal(url.searchParams.get('branch'), 'main');
  assert.equal(observed.options.method, 'GET');
  assert.equal(observed.options.redirect, 'error');
  assert.ok(observed.options.signal instanceof AbortSignal);
  assert.equal(observed.url.includes('secret-sentinel'), false);
  await assert.rejects(githubClient(cfg, 'secret-sentinel', () => Promise.resolve(({ ok: false, status: 403 })))(cfg.start, cfg.end, 1), /github_http_403/).catch(assert.fail);
});

test('real entry point writes both required artifacts with measured results', async t => {
  const root = temp(t);
  const code = await main({ root, env, now, client: api(Array.from({ length: 5 }, (value, i) => run(i + 1))) }).catch(assert.fail);
  assert.equal(code, 0);
  assert.equal(report(root).complete, true);
  assert.equal(report(root).totals.observedRuns, 5);
  assert.equal(report(root).eligibleWorkflows, 1);
  assert.match(fs.readFileSync(path.join(root, 'automation/reports/workflow-slo-latest.md'), 'utf8'), /Observed runs: 5/);
});

test('failed collection replaces stale success with error artifacts, null metrics and no private error text', async t => {
  const root = temp(t);
  await main({ root, env, now, client: api([run(1)]) }).catch(assert.fail);
  const client = githubClient(cfg, 'secret-sentinel', () => Promise.reject(new Error('secret-sentinel private endpoint')));
  assert.equal(await main({ root, env, now, client }).catch(assert.fail), 1);
  const result = report(root);
  assert.equal(result.status, 'error');
  assert.equal(result.complete, false);
  assert.equal(result.recoveryEligible, false);
  assert.equal(result.flagged, null);
  assert.equal(result.totals, null);
  const outputs = fs.readFileSync(path.join(root, 'automation/reports/workflow-slo-latest.json'), 'utf8') + fs.readFileSync(path.join(root, 'automation/reports/workflow-slo-latest.md'), 'utf8');
  assert.equal(outputs.includes('secret-sentinel'), false);
  assert.match(outputs, /github_request_failed/);
});

test('an empty successful listing is not sufficient evidence to close an incident', async t => {
  const root = temp(t);
  assert.equal(await main({ root, env, now, client: api([]) }).catch(assert.fail), 0);
  assert.equal(report(root).recoveryEligible, false);
  assert.equal(report(root).eligibleWorkflows, 0);
});

test('refuses symlinked output directories without writing outside the report tree', async t => {
  const root = temp(t), outside = temp(t);
  fs.mkdirSync(path.join(root, 'automation'));
  fs.symlinkSync(outside, path.join(root, 'automation/reports'));
  await assert.rejects(main({ root, env, now, client: api([]) }), /unsafe_report_directory/).catch(assert.fail);
  assert.deepEqual(fs.readdirSync(outside), []);
});
