#!/usr/bin/env python3
"""Exercise the actual scoreboard program with offline GitHub API fixtures."""

import contextlib
import copy
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import textwrap
import unittest
from unittest.mock import patch


WORKFLOW = Path(os.environ.get(
    "SCOREBOARD_WORKFLOW_PATH",
    Path(__file__).resolve().parents[2] / ".github/workflows/apps-release-scoreboard.yml",
))
workflow_source = WORKFLOW.read_text(encoding="utf-8")
program = textwrap.dedent(workflow_source.split("          python3 - <<'PY'\n", 1)[1]
                         .split("          PY\n", 1)[0])
WORKFLOWS = (
    "ai-post-push-route-verify.yml",
    "apps-i18n-release-contract.yml",
    "apps-production-content-canary.yml",
    "apps-translation-family-coupling.yml",
    "apps-release-evidence-manifest.yml",
    "apps-deployed-source-drift.yml",
    "apps-rollback-readiness.yml",
)
OBSERVERS = (
    WORKFLOWS[0], WORKFLOWS[2], WORKFLOWS[5], WORKFLOWS[6],
)


def run_record(run_id=10, conclusion="success", event="schedule", status="completed"):
    return {
        "id": run_id,
        "status": status,
        "conclusion": conclusion,
        "event": event,
        "head_sha": f"{run_id:040x}",
        "html_url": f"https://github.com/example/site/actions/runs/{run_id}",
        "updated_at": "2026-12-08T18:21:00Z",
    }


def execute_scoreboard(overrides=None, api_error=None):
    fixtures = {name: [run_record()] for name in WORKFLOWS}
    fixtures.update(copy.deepcopy(overrides or {}))
    requests = []

    def api(command, **kwargs):
        if api_error:
            raise api_error
        assert command[:2] == ["gh", "api"], command
        assert kwargs == {"text": True}, kwargs
        path = command[2]
        assert path.startswith("repos/example/site/actions/workflows/"), path
        assert path.endswith("/runs?branch=main&per_page=10"), path
        name = path.split("/workflows/", 1)[1].split("/runs?", 1)[0]
        requests.append(name)
        return json.dumps({"workflow_runs": fixtures[name]})

    with tempfile.TemporaryDirectory() as temporary:
        directory = Path(temporary)
        (directory / "automation/reports").mkdir(parents=True)
        summary = directory / "summary.md"
        exit_code = 0
        previous = Path.cwd()
        try:
            os.chdir(directory)
            with patch.dict(os.environ, {
                "GITHUB_REPOSITORY": "example/site",
                "GITHUB_STEP_SUMMARY": str(summary),
            }), patch("subprocess.check_output", side_effect=api), contextlib.redirect_stdout(io.StringIO()):
                try:
                    exec(compile(program, str(WORKFLOW), "exec"), {"__name__": "__main__"})
                except SystemExit as error:
                    exit_code = error.code
        finally:
            os.chdir(previous)
        report = json.loads((directory / "automation/reports/apps-release-scoreboard.json").read_text())
        assert requests == list(WORKFLOWS), requests
        return report, summary.read_text(), exit_code


def signal(report, workflow):
    return next(row for row in report["signals"] if row["workflow"] == workflow)


class ScoreboardEvidenceTests(unittest.TestCase):
    def test_observed_december_8_skip_set_is_unknown_evidence(self):
        # Scoreboard run 48127673002 counted these skipped observers as two
        # critical failures even though no route/drift validation executed.
        report, _, code = execute_scoreboard({
            "ai-post-push-route-verify.yml": [run_record(48127716620, "skipped", "workflow_run")],
            "apps-deployed-source-drift.yml": [run_record(48127716238, "skipped", "workflow_run")],
            "apps-rollback-readiness.yml": [run_record(48127733662, "skipped", "workflow_run")],
        })
        for workflow in (OBSERVERS[0], OBSERVERS[2], OBSERVERS[3]):
            self.assertEqual(signal(report, workflow)["state"], "unknown")
        self.assertEqual((report["critical_terminal_failures"], code), (0, 0))
        self.assertEqual(report["overall"], "no-terminal-failure")

    def test_skipped_observers_keep_the_latest_executed_evidence(self):
        for workflow in OBSERVERS:
            with self.subTest(workflow=workflow):
                report, summary, code = execute_scoreboard({workflow: [
                    run_record(11, "skipped", "workflow_run"), run_record(10),
                ]})
                row = signal(report, workflow)
                self.assertEqual((row["state"], row["run_id"]), ("green", 10))
                self.assertEqual(row["head_sha"], f"{10:040x}")
                self.assertIn("[10](https://github.com/example/site/actions/runs/10)", summary)
                self.assertEqual((report["critical_terminal_failures"], code), (0, 0))

    def test_only_skipped_observer_is_unknown_never_green(self):
        for workflow in OBSERVERS:
            with self.subTest(workflow=workflow):
                report, _, code = execute_scoreboard({workflow: [run_record(11, "skipped", "workflow_run")]})
                self.assertEqual(signal(report, workflow)["state"], "unknown")
                self.assertEqual(signal(report, workflow)["run_id"], 11)
                self.assertEqual(report["overall"], "no-terminal-failure")
                self.assertEqual(code, 0)

    def test_schedule_and_manual_skips_remain_failures(self):
        for event in ("schedule", "workflow_dispatch", "push"):
            for workflow in OBSERVERS[:-1]:
                with self.subTest(workflow=workflow, event=event):
                    report, _, code = execute_scoreboard({workflow: [run_record(11, "skipped", event)]})
                    self.assertEqual(signal(report, workflow)["state"], "red")
                    self.assertEqual((report["critical_terminal_failures"], code), (1, 1))

    def test_unrecognized_workflow_skip_remains_a_failure(self):
        workflow = "apps-i18n-release-contract.yml"
        report, _, code = execute_scoreboard({workflow: [run_record(11, "skipped", "workflow_run")]})
        self.assertEqual(signal(report, workflow)["state"], "red")
        self.assertEqual(code, 1)

    def test_real_failure_timeout_and_neutral_stay_red(self):
        for conclusion in ("failure", "timed_out", "neutral", "action_required"):
            with self.subTest(conclusion=conclusion):
                workflow = "ai-post-push-route-verify.yml"
                report, _, code = execute_scoreboard({workflow: [run_record(11, conclusion, "workflow_run")]})
                self.assertEqual(signal(report, workflow)["state"], "red")
                self.assertEqual((report["critical_terminal_failures"], code), (1, 1))

    def test_skipped_observer_does_not_hide_prior_real_failure(self):
        workflow = "apps-deployed-source-drift.yml"
        report, _, code = execute_scoreboard({workflow: [
            run_record(12, "skipped", "workflow_run"),
            run_record(11, "failure", "workflow_run"),
            run_record(10),
        ]})
        self.assertEqual((signal(report, workflow)["state"], signal(report, workflow)["run_id"]), ("red", 11))
        self.assertEqual(code, 1)

    def test_newer_pending_check_is_not_replaced_with_older_green(self):
        workflow = "ai-post-push-route-verify.yml"
        for status in ("queued", "in_progress", "waiting", "pending"):
            with self.subTest(status=status):
                report, _, code = execute_scoreboard({workflow: [run_record(11, None, "workflow_run", status), run_record()]})
                self.assertEqual((signal(report, workflow)["state"], signal(report, workflow)["run_id"]), ("pending", 11))
                self.assertEqual(code, 0)

    def test_nonterminal_skip_is_not_discarded(self):
        workflow = "apps-production-content-canary.yml"
        report, _, _ = execute_scoreboard({workflow: [run_record(11, "skipped", "workflow_run", "in_progress"), run_record()]})
        self.assertEqual((signal(report, workflow)["state"], signal(report, workflow)["run_id"]), ("pending", 11))

    def test_cancellation_does_not_hide_prior_failure(self):
        workflow = "apps-i18n-release-contract.yml"
        report, _, code = execute_scoreboard({workflow: [run_record(11, "cancelled"), run_record(10, "failure")]})
        self.assertEqual((signal(report, workflow)["state"], signal(report, workflow)["run_id"]), ("red", 10))
        self.assertEqual(code, 1)

    def test_absent_runs_remain_unknown(self):
        workflow = "apps-deployed-source-drift.yml"
        report, _, code = execute_scoreboard({workflow: []})
        self.assertEqual((signal(report, workflow)["state"], signal(report, workflow)["run_id"]), ("unknown", None))
        self.assertEqual(code, 0)

    def test_api_failure_propagates_without_false_success(self):
        with self.assertRaises(subprocess.CalledProcessError):
            execute_scoreboard(api_error=subprocess.CalledProcessError(1, ["gh", "api"]))

    def test_noncritical_failure_is_still_visible(self):
        workflow = "apps-rollback-readiness.yml"
        report, _, code = execute_scoreboard({workflow: [run_record(11, "failure", "workflow_run")]})
        self.assertEqual(signal(report, workflow)["state"], "red")
        self.assertEqual(report["critical_terminal_failures"], 0)
        self.assertEqual(code, 0)


if __name__ == "__main__":
    unittest.main()
