"""Exercise the actual inline collector and unchanged readiness gate offline."""

import copy
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import textwrap
import unittest


WORKFLOW = Path(__file__).resolve().parents[2] / ".github/workflows/apps-rollback-readiness.yml"
REPO = "example/site"
PREFIX = f"repos/{REPO}"
VERIFIERS = f"{PREFIX}/actions/workflows/ai-post-push-route-verify.yml/runs?branch=main&status=success&per_page=50"
TRIGGER = f"{PREFIX}/actions/runs/20"
ATTEMPT_JOBS = f"{TRIGGER}/attempts/1/jobs?per_page=100"
SHA = "a" * 40


def jobs_path(run_id):
    return f"{PREFIX}/actions/runs/{run_id}/jobs?filter=latest&per_page=100"


def fixtures():
    publisher = {
        "id": 10, "path": ".github/workflows/gh-pages.yml", "head_sha": SHA,
        "head_branch": "main", "status": "completed", "conclusion": "success",
        "updated_at": "2026-11-20T10:00:00Z", "run_attempt": 1,
    }
    verifier = dict(
        publisher, id=20, workflow_id=30,
        path=".github/workflows/ai-post-push-route-verify.yml",
        updated_at="2026-11-20T10:03:00Z",
        repository={"full_name": REPO}, head_repository={"full_name": REPO},
    )
    deploy_job = {
        "id": 100, "name": "deploy", "status": "completed", "conclusion": "success",
        "steps": [{
            "name": "Deploy to GitHub Pages", "status": "completed", "conclusion": "success",
            "completed_at": "2026-11-20T10:00:00Z",
        }],
    }
    probe_job = {
        "id": 200, "run_id": 20, "run_attempt": 1, "head_sha": SHA,
        "name": "verify", "status": "completed", "conclusion": "success",
        "steps": [{
            "name": "Verify critical Apps release routes", "status": "completed",
            "conclusion": "success", "started_at": "2026-11-20T10:01:00Z",
            "completed_at": "2026-11-20T10:02:00Z",
        }],
    }
    data = {
        VERIFIERS: {"workflow_runs": []},
        f"{PREFIX}/commits/main": {"sha": SHA},
        TRIGGER: verifier,
        jobs_path(10): {"jobs": [deploy_job], "total_count": 1},
        jobs_path(20): {"jobs": [copy.deepcopy(probe_job)], "total_count": 1},
        ATTEMPT_JOBS: {"jobs": [probe_job], "total_count": 1},
    }
    for workflow in ("gh-pages.yml", "static-deploy.yml", "deploy-on-push.yml"):
        data[f"{PREFIX}/actions/workflows/{workflow}/runs?branch=main&status=success&per_page=20"] = {
            "workflow_runs": [publisher] if workflow == "gh-pages.yml" else [],
            "total_count": 1 if workflow == "gh-pages.yml" else 0,
        }
    event = {"action": "completed", "repository": {"full_name": REPO}, "workflow_run": copy.deepcopy(verifier)}
    return data, event


class TriggeredVerifierTests(unittest.TestCase):
    def run_validator(self, responses, event, event_name="workflow_run"):
        raw = WORKFLOW.read_text(encoding="utf-8")
        source = textwrap.dedent(raw.split("python3 - <<'PY'\n", 1)[1].split("          PY", 1)[0])
        bootstrap = textwrap.dedent("""
            import builtins, io, json, os, subprocess, urllib.request
            responses = json.loads(os.environ['OFFLINE_RESPONSES'])
            def fake_gh(args, **kwargs):
                assert args[:2] == ['gh', 'api'], args
                with open('requests.jsonl', 'a', encoding='utf-8') as calls:
                    calls.write(json.dumps(args[2]) + '\\n')
                value = responses[args[2]]
                if value == 'API_FAILURE':
                    raise subprocess.CalledProcessError(1, args)
                return json.dumps(value)
            def fake_urlopen(request, **kwargs):
                assert '/compare/' in request.full_url
                return io.BytesIO(json.dumps({'status':'identical','ahead_by':0,'behind_by':0,'total_commits':0}).encode())
            subprocess.check_output = fake_gh
            urllib.request.urlopen = fake_urlopen
            # Also replay the pre-fix integration workflow's shell-produced inputs.
            original_open = builtins.open
            def fake_open(path, *args, **kwargs):
                if path == '/tmp/verifiers.json':
                    return io.StringIO(json.dumps(responses[os.environ['VERIFIERS_PATH']]))
                if path == '/tmp/main.json':
                    return io.StringIO(json.dumps({'sha': 'a' * 40}))
                return original_open(path, *args, **kwargs)
            builtins.open = fake_open
        """)
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            report = root / "automation/reports/apps-rollback-readiness.json"
            report.parent.mkdir(parents=True)
            event_file = root / "event.json"
            event_file.write_text(json.dumps(event), encoding="utf-8")
            result = subprocess.run(
                [sys.executable, "-c", bootstrap + "\n" + source], cwd=directory,
                env={**os.environ, "GITHUB_REPOSITORY": REPO, "GH_TOKEN": "synthetic-test-token",
                     "GITHUB_EVENT_NAME": event_name, "GITHUB_EVENT_PATH": str(event_file),
                     "VERIFIERS_PATH": VERIFIERS, "OFFLINE_RESPONSES": json.dumps(responses)},
                text=True, capture_output=True, timeout=10,
            )
            ledger = json.loads(report.read_text(encoding="utf-8")) if report.exists() else {}
            calls_file = root / "requests.jsonl"
            calls = [json.loads(line) for line in calls_file.read_text(encoding="utf-8").splitlines()] if calls_file.exists() else []
            return result, ledger, calls

    def assert_blocked(self, output):
        result, report, _ = output
        self.assertNotEqual(result.returncode, 0, result.stdout)
        for unrelated_error in ("SyntaxError", "IndentationError", "NameError", "KeyError"):
            self.assertNotIn(unrelated_error, result.stderr)
        self.assertIsNone(report.get("rollback_candidate_sha"))
        self.assertFalse(report.get("automatic_rollback_allowed", False))

    def test_triggering_probe_missing_from_listing_still_requires_executed_evidence(self):
        data, event = fixtures()
        result, report, calls = self.run_validator(data, event)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["post_deploy_verifier"]["run_id"], 20)
        self.assertEqual(report["rollback_candidate_sha"], SHA)
        self.assertFalse(report["automatic_rollback_allowed"])
        self.assertIn(TRIGGER, calls)
        self.assertIn(ATTEMPT_JOBS, calls)
        self.assertNotIn(jobs_path(20), calls)

    def test_direct_run_replaces_stale_indexed_copy(self):
        data, event = fixtures()
        data[VERIFIERS]["workflow_runs"] = [dict(data[TRIGGER], conclusion="failure")]
        result, report, calls = self.run_validator(data, event)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["post_deploy_verifier"]["run_id"], 20)
        self.assertEqual(calls.count(ATTEMPT_JOBS), 1)

    def test_invalid_event_never_falls_back_to_indexed_success(self):
        invalid_events = [None, {}, {"action": "requested"}, {"repository": {"full_name": "other/site"}}]
        for invalid in invalid_events:
            with self.subTest(event=invalid):
                data, event = fixtures()
                data[VERIFIERS]["workflow_runs"] = [copy.deepcopy(data[TRIGGER])]
                if isinstance(invalid, dict) and invalid:
                    event.update(invalid)
                else:
                    event = invalid
                self.assert_blocked(self.run_validator(data, event))

    def test_invalid_direct_run_never_falls_back_to_indexed_success(self):
        invalid_fields = {
            "id": 21, "workflow_id": 31, "run_attempt": 2, "head_sha": "b" * 40,
            "path": ".github/workflows/other.yml", "head_branch": "feature",
            "status": "in_progress", "conclusion": "failure",
            "repository": {"full_name": "other/site"},
            "head_repository": {"full_name": "fork/site"},
        }
        for key, value in invalid_fields.items():
            with self.subTest(field=key):
                data, event = fixtures()
                data[VERIFIERS]["workflow_runs"] = [copy.deepcopy(data[TRIGGER])]
                data[TRIGGER][key] = value
                self.assert_blocked(self.run_validator(data, event))

    def test_invalid_trigger_identity_is_rejected_before_direct_lookup(self):
        for value in (None, True, 0, -1, "20"):
            with self.subTest(run_id=value):
                data, event = fixtures()
                event["workflow_run"]["id"] = value
                output = self.run_validator(data, event)
                self.assert_blocked(output)
                self.assertNotIn(TRIGGER, output[2])

    def test_direct_lookup_failure_remains_blocked_with_indexed_success(self):
        data, event = fixtures()
        data[VERIFIERS]["workflow_runs"] = [copy.deepcopy(data[TRIGGER])]
        data[TRIGGER] = "API_FAILURE"
        self.assert_blocked(self.run_validator(data, event))

    def test_probe_before_publication_remains_blocked(self):
        data, event = fixtures()
        data[ATTEMPT_JOBS]["jobs"][0]["steps"][0]["started_at"] = "2026-11-20T09:59:00Z"
        self.assert_blocked(self.run_validator(data, event))

    def test_failed_or_unexecuted_probe_remains_blocked(self):
        for change in ({"conclusion": "failure"}, {"conclusion": "skipped"}, {"started_at": None}, {"name": "Advisory routes"}):
            with self.subTest(change=change):
                data, event = fixtures()
                data[ATTEMPT_JOBS]["jobs"][0]["steps"][0].update(change)
                self.assert_blocked(self.run_validator(data, event))

    def test_changed_job_attempt_or_identity_remains_blocked(self):
        for key, value in (("run_attempt", 2), ("run_id", 21), ("head_sha", "b" * 40)):
            with self.subTest(field=key):
                data, event = fixtures()
                data[ATTEMPT_JOBS]["jobs"][0][key] = value
                self.assert_blocked(self.run_validator(data, event))

    def test_incomplete_or_failed_attempt_jobs_remain_blocked(self):
        for value in ({"jobs": [], "total_count": 1}, "API_FAILURE"):
            with self.subTest(response=value):
                data, event = fixtures()
                data[ATTEMPT_JOBS] = value
                self.assert_blocked(self.run_validator(data, event))

    def test_scheduled_and_manual_runs_keep_listing_behavior(self):
        for event_name in ("schedule", "workflow_dispatch", "push"):
            with self.subTest(event=event_name):
                data, event = fixtures()
                output = self.run_validator(data, event, event_name)
                self.assert_blocked(output)
                self.assertNotIn(TRIGGER, output[2])
                data[VERIFIERS]["workflow_runs"] = [copy.deepcopy(data[TRIGGER])]
                result, report, calls = self.run_validator(data, event, event_name)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(report["post_deploy_verifier"]["run_id"], 20)
                self.assertIn(jobs_path(20), calls)
                self.assertNotIn(TRIGGER, calls)


if __name__ == "__main__":
    unittest.main()
