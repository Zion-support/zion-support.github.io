"""Execute the workflow's real report code with isolated, offline GitHub fixtures."""
import contextlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import textwrap
import unittest
from unittest.mock import patch

REPOSITORY = "Zion-support/zion-support.github.io"
WORKFLOW = Path(os.environ.get(
    "SCOREBOARD_WORKFLOW",
    Path(__file__).resolve().parents[2] / ".github/workflows/apps-release-scoreboard.yml",
))
CONSUMERS = (
    "ai-post-push-route-verify.yml",
    "apps-production-content-canary.yml",
    "apps-deployed-source-drift.yml",
    "apps-rollback-readiness.yml",
)
OTHER_WORKFLOWS = (
    "apps-i18n-release-contract.yml",
    "apps-translation-family-coupling.yml",
    "apps-release-evidence-manifest.yml",
)
CRITICAL_CONSUMERS = CONSUMERS[:3]


def make_run(run_id, conclusion="success", event="workflow_run", status="completed"):
    return {
        "id": run_id, "status": status, "conclusion": conclusion, "event": event,
        "head_sha": "a" * 40, "updated_at": "2026-12-08T18:14:00Z",
        "html_url": f"https://github.com/{REPOSITORY}/actions/runs/{run_id}",
    }


def execute_report(overrides=None, api_error=None, ref="refs/heads/main", sha="a"*40):
    workflow = WORKFLOW.read_text(encoding="utf-8")
    marker = "          python3 - <<'PY'\n"
    if workflow.count(marker) != 1:
        raise AssertionError("Expected exactly one inline scoreboard program")
    program = textwrap.dedent(workflow.split(marker, 1)[1].split("\n          PY", 1)[0])
    fixtures = {name: [make_run(i + 1)] for i, name in enumerate(CONSUMERS + OTHER_WORKFLOWS)}
    fixtures.update(overrides or {})
    called = []

    def fake_api(args, text):
        if api_error:
            raise api_error
        if len(args) != 3 or args[:2] != ["gh", "api"] or text is not True:
            raise AssertionError(f"Unexpected subprocess: {args!r}")
        prefix = f"repos/{REPOSITORY}/actions/workflows/"
        suffix = "/runs?branch=main&per_page=10"
        endpoint = args[2]
        if not endpoint.startswith(prefix) or not endpoint.endswith(suffix):
            raise AssertionError(f"Unexpected API endpoint: {endpoint}")
        filename = endpoint[len(prefix):-len(suffix)]
        if filename not in fixtures:
            raise AssertionError(f"Unknown workflow: {filename}")
        called.append(filename)
        return json.dumps({"workflow_runs": fixtures[filename]})

    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "automation/reports").mkdir(parents=True)
        summary = root / "summary.md"
        previous = Path.cwd()
        try:
            os.chdir(root)
            with patch.dict(os.environ, {
                "GITHUB_REPOSITORY": REPOSITORY,
                "GITHUB_STEP_SUMMARY": str(summary),
                "GITHUB_REF": ref,
                "GITHUB_SHA": sha,
            }), patch("subprocess.check_output", side_effect=fake_api), contextlib.redirect_stdout(io.StringIO()):
                code = 0
                try:
                    exec(compile(program, str(WORKFLOW), "exec"), {"__name__": "__main__"})
                except SystemExit as error:
                    code = error.code
            report = json.loads((root / "automation/reports/apps-release-scoreboard.json").read_text())
            if set(called) != set(fixtures) or len(called) != len(fixtures):
                raise AssertionError("Every configured signal must be collected exactly once")
            return code, report, summary.read_text()
        finally:
            os.chdir(previous)


def signal(report, workflow):
    return next(row for row in report["signals"] if row["workflow"] == workflow)


class ScoreboardEvidenceTests(unittest.TestCase):
    def test_only_conditional_skips_are_unknown_never_green(self):
        code, report, summary = execute_report({
            name: [make_run(100 + i, "skipped")] for i, name in enumerate(CONSUMERS)
        })
        self.assertEqual(code, 0)
        self.assertEqual(report["critical_terminal_failures"], 0)
        self.assertEqual(report["overall"], "no-terminal-failure")
        for name in CONSUMERS:
            self.assertEqual(signal(report, name)["state"], "unknown")
            self.assertEqual(signal(report, name)["conclusion"], "skipped")
        self.assertIn("unknown", summary)

    def test_skips_do_not_hide_previous_executed_failures(self):
        for name in CRITICAL_CONSUMERS:
            with self.subTest(workflow=name):
                code, report, _ = execute_report({
                    name: [make_run(102, "skipped"), make_run(101, "failure")],
                })
                self.assertEqual(code, 1)
                self.assertEqual(report["critical_terminal_failures"], 1)
                self.assertEqual(signal(report, name)["run_id"], 101)
                self.assertEqual(signal(report, name)["state"], "red")

    def test_skips_select_previous_real_success(self):
        for name in CONSUMERS:
            with self.subTest(workflow=name):
                code, report, _ = execute_report({
                    name: [make_run(102, "skipped"), make_run(101)],
                })
                self.assertEqual(code, 0)
                self.assertEqual(signal(report, name)["run_id"], 101)
                self.assertEqual(signal(report, name)["conclusion"], "success")

    def test_schedule_push_and_manual_skips_stay_failures(self):
        for event in ("schedule", "push", "workflow_dispatch"):
            for name in CRITICAL_CONSUMERS:
                with self.subTest(event=event, workflow=name):
                    code, report, _ = execute_report({name: [make_run(101, "skipped", event)]})
                    self.assertEqual(code, 1)
                    self.assertEqual(signal(report, name)["state"], "red")

    def test_unlisted_workflow_skip_stays_failure(self):
        name = "apps-i18n-release-contract.yml"
        code, report, _ = execute_report({name: [make_run(101, "skipped")]})
        self.assertEqual(code, 1)
        self.assertEqual(signal(report, name)["state"], "red")

    def test_terminal_errors_remain_red(self):
        for conclusion in ("failure", "timed_out", "action_required", "startup_failure"):
            with self.subTest(conclusion=conclusion):
                name = CRITICAL_CONSUMERS[0]
                code, report, _ = execute_report({name: [make_run(101, conclusion)]})
                self.assertEqual(code, 1)
                self.assertEqual(signal(report, name)["state"], "red")

    def test_pending_is_pending_and_never_green(self):
        for status in ("queued", "in_progress"):
            with self.subTest(status=status):
                name = CRITICAL_CONSUMERS[0]
                code, report, _ = execute_report({
                    name: [make_run(102, None, status=status), make_run(101, "failure")],
                })
                self.assertEqual(code, 0)
                self.assertEqual(signal(report, name)["state"], "pending")
                self.assertEqual(signal(report, name)["run_id"], 102)

    def test_missing_and_cancelled_evidence_is_unknown(self):
        for runs in ([], [make_run(101, "cancelled")]):
            with self.subTest(runs=runs):
                name = CRITICAL_CONSUMERS[0]
                code, report, _ = execute_report({name: runs})
                self.assertEqual(code, 0)
                self.assertEqual(signal(report, name)["state"], "unknown")

    def test_informational_checks_do_not_mask_another_critical_failure(self):
        fixtures = {name: [make_run(100 + i, "skipped")] for i, name in enumerate(CONSUMERS)}
        fixtures["apps-i18n-release-contract.yml"] = [make_run(200, "failure", "push")]
        code, report, _ = execute_report(fixtures)
        self.assertEqual(code, 1)
        self.assertEqual(report["overall"], "red")
        self.assertEqual(report["critical_terminal_failures"], 1)

    def test_exact_main_snapshot_scope_for_all_green(self):
        code, report, summary = execute_report()
        self.assertEqual(code, 0)
        self.assertEqual(report["main_snapshot_sha"], "a"*40)
        self.assertEqual(report["green_evidence_scope_counts"], {
            "exact-main-snapshot": 7, "other-main-sha": 0, "unavailable": 0,
        })
        self.assertTrue(all(row["evidence_scope"] == "exact-main-snapshot" for row in report["signals"]))
        self.assertIn("**7/7**", summary)
        self.assertIn("does not establish Pages deployment freshness", summary)

    def test_historical_successes_are_green_but_not_exact_snapshot_coverage(self):
        code, report, summary = execute_report({
            name: [dict(make_run(100+i), head_sha=hex(i+11)[2:]*40)]
            for i, name in enumerate(OTHER_WORKFLOWS)
        })
        self.assertEqual(code, 0)
        self.assertEqual(report["critical_terminal_failures"], 0)
        self.assertEqual(report["overall"], "no-terminal-failure")
        self.assertEqual(report["green_evidence_scope_counts"], {
            "exact-main-snapshot": 4, "other-main-sha": 3, "unavailable": 0,
        })
        for name in OTHER_WORKFLOWS:
            self.assertEqual(signal(report, name)["state"], "green")
            self.assertEqual(signal(report, name)["evidence_scope"], "other-main-sha")
        self.assertIn("**4/7**", summary)
        self.assertIn("historical/non-exact): **3**", summary)

    def test_missing_invalid_or_non_main_reference_does_not_claim_exact_coverage(self):
        for ref, sha in (("refs/heads/other", "a"*40), ("refs/heads/main", ""), ("refs/heads/main", "invalid")):
            with self.subTest(ref=ref, sha=sha):
                code, report, summary = execute_report(ref=ref, sha=sha)
                self.assertEqual(code, 0)
                self.assertIsNone(report["main_snapshot_sha"])
                self.assertEqual(report["green_evidence_scope_counts"], {
                    "exact-main-snapshot": 0, "other-main-sha": 0, "unavailable": 7,
                })
                self.assertIn("Main trigger SHA: `unavailable`", summary)

    def test_missing_run_sha_cannot_count_as_exact_green(self):
        name = CRITICAL_CONSUMERS[0]
        code, report, _ = execute_report({
            name: [dict(make_run(101), head_sha=None)],
        })
        self.assertEqual(code, 0)
        self.assertEqual(signal(report, name)["state"], "green")
        self.assertEqual(signal(report, name)["evidence_scope"], "unavailable")
        self.assertEqual(report["green_evidence_scope_counts"]["unavailable"], 1)

    def test_historical_red_remains_a_terminal_failure(self):
        name = CRITICAL_CONSUMERS[0]
        code, report, _ = execute_report({
            name: [dict(make_run(101, "failure"), head_sha="b"*40)],
        })
        self.assertEqual(code, 1)
        self.assertEqual(signal(report, name)["state"], "red")
        self.assertEqual(signal(report, name)["evidence_scope"], "other-main-sha")
        self.assertEqual(report["critical_terminal_failures"], 1)

    def test_api_errors_propagate(self):
        with self.assertRaises(subprocess.CalledProcessError):
            execute_report(api_error=subprocess.CalledProcessError(1, ["gh", "api"]))


if __name__ == "__main__":
    unittest.main()
