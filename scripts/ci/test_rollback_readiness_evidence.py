"""Exercise the actual rollback validator with synthetic, offline API responses."""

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
PUBLISHERS = ("gh-pages.yml", "static-deploy.yml", "deploy-on-push.yml")
DEPLOYED_SHA = "a" * 40
MAIN_SHA = "b" * 40


def publisher_path(workflow):
    return f"{PREFIX}/actions/workflows/{workflow}/runs?branch=main&status=completed&per_page=20"


def jobs_path(run_id):
    return f"{PREFIX}/actions/runs/{run_id}/attempts/1/jobs?per_page=100"


def fixtures():
    run = {
        "id": 10,
        "path": ".github/workflows/gh-pages.yml",
        "head_sha": DEPLOYED_SHA,
        "head_branch": "main",
        "status": "completed",
        "conclusion": "success",
        "updated_at": "2026-11-20T10:00:00Z",
        "run_attempt": 1,
    }
    deploy_job = {
        "id": 100,
        "name": "deploy",
        "status": "completed",
        "conclusion": "success",
        "steps": [{
            "name": "Deploy to GitHub Pages",
            "status": "completed",
            "conclusion": "success",
            "completed_at": "2026-11-20T10:00:00Z",
        }],
    }
    probe_job = {
        "id": 200,
        "name": "validate-production / validate",
        "status": "completed",
        "conclusion": "success",
        "steps": [{
            "name": "Verify published critical Apps routes",
            "status": "completed",
            "conclusion": "success",
            "started_at": "2026-11-20T10:01:00Z",
            "completed_at": "2026-11-20T10:02:00Z",
        }, {
            "name": "Attest successful published Apps route probe",
            "status": "completed",
            "conclusion": "success",
            "started_at": "2026-11-20T10:02:00Z",
            "completed_at": "2026-11-20T10:03:00Z",
        }],
    }
    data = {
        f"{PREFIX}/commits/main": {"sha": MAIN_SHA},
        jobs_path(10): {"jobs": [deploy_job, probe_job], "total_count": 2},
    }
    for workflow in PUBLISHERS:
        data[publisher_path(workflow)] = {"workflow_runs": [], "total_count": 0}
    data[publisher_path(PUBLISHERS[0])] = {"workflow_runs": [run], "total_count": 1}
    return data


class RollbackEvidenceTests(unittest.TestCase):
    def run_validator(self, responses):
        raw = WORKFLOW.read_text(encoding="utf-8")
        source = textwrap.dedent(raw.split("python3 - <<'PY'\n", 1)[1].split("          PY", 1)[0])
        bootstrap = textwrap.dedent("""
            import io, json, os, subprocess, urllib.request
            responses = json.loads(os.environ['OFFLINE_RESPONSES'])
            def fake_gh(args, **kwargs):
                assert args[:2] == ['gh', 'api'], args
                value = responses[args[2]]
                if value == 'API_FAILURE':
                    raise subprocess.CalledProcessError(1, args)
                return json.dumps(value)
            def fake_urlopen(request, **kwargs):
                assert '/compare/' in request.full_url
                return io.BytesIO(json.dumps({'status':'ahead','ahead_by':1,'behind_by':0,'total_commits':1}).encode())
            subprocess.check_output = fake_gh
            urllib.request.urlopen = fake_urlopen
        """)
        with tempfile.TemporaryDirectory() as directory:
            report = Path(directory) / "automation/reports/apps-rollback-readiness.json"
            report.parent.mkdir(parents=True)
            result = subprocess.run(
                [sys.executable, "-c", bootstrap + "\n" + source],
                cwd=directory,
                env={**os.environ, "GITHUB_REPOSITORY": REPO, "GH_TOKEN": "synthetic-test-token", "OFFLINE_RESPONSES": json.dumps(responses)},
                text=True,
                capture_output=True,
                timeout=10,
            )
            self.assertTrue(report.exists(), result.stderr)
            return result, json.loads(report.read_text(encoding="utf-8"))

    def assert_blocked(self, result, report, status):
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(report["validation_status"], status)
        self.assertIsNone(report["rollback_candidate_sha"])
        self.assertFalse(report["automatic_rollback_allowed"])

    def test_initial_api_failure_preserves_error_ledger(self):
        data = fixtures()
        data[f"{PREFIX}/commits/main"] = "API_FAILURE"
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "validator_error")
        self.assertEqual(report["validation_stage"], "reading_main")

    def test_missing_publication_preserves_hold_ledger(self):
        data = fixtures()
        data[publisher_path(PUBLISHERS[0])] = {"workflow_runs": [], "total_count": 0}
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")
        self.assertIn("No executed successful Pages deployment", report["failure_reason"])

    def test_skipped_deploy_never_becomes_candidate(self):
        data = fixtures()
        data[jobs_path(10)]["jobs"][0]["conclusion"] = "skipped"
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")

    def test_missing_probe_preserves_observed_deploy_without_candidate(self):
        data = fixtures()
        data[jobs_path(10)]["jobs"].pop()
        data[jobs_path(10)]["total_count"] = 1
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")
        self.assertEqual(report["observed_deploy_sha"], DEPLOYED_SHA)
        self.assertIn("successful critical Apps route probe", report["failure_reason"])

    def test_probe_before_publication_cannot_certify_release(self):
        data = fixtures()
        data[jobs_path(10)]["jobs"][1]["steps"][0]["started_at"] = "2026-11-20T09:59:00Z"
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")

    def test_masked_probe_failure_cannot_be_attested(self):
        data = fixtures()
        steps = data[jobs_path(10)]["jobs"][1]["steps"]
        steps[1].update(status="completed", conclusion="skipped")
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")

    def test_probe_from_another_run_cannot_certify_latest_deploy(self):
        data = fixtures()
        old_run = data[publisher_path(PUBLISHERS[0])]["workflow_runs"][0]
        new_run = dict(old_run, id=11, head_sha=MAIN_SHA)
        data[publisher_path(PUBLISHERS[0])]["workflow_runs"].append(new_run)
        data[publisher_path(PUBLISHERS[0])]["total_count"] = 2
        deploy_job = dict(data[jobs_path(10)]["jobs"][0], steps=[
            dict(data[jobs_path(10)]["jobs"][0]["steps"][0], completed_at="2026-11-20T10:03:00Z")
        ])
        data[jobs_path(11)] = {"jobs": [deploy_job], "total_count": 1}
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")
        self.assertEqual(report["observed_deploy_sha"], MAIN_SHA)

    def test_latest_executed_deploy_with_failed_publisher_blocks_older_release(self):
        data = fixtures()
        publisher = data[publisher_path(PUBLISHERS[0])]
        latest = dict(publisher["workflow_runs"][0], id=12, head_sha=MAIN_SHA, conclusion="failure")
        publisher["workflow_runs"].append(latest)
        publisher["total_count"] = 2
        publish = data[jobs_path(10)]["jobs"][0]
        publish = dict(publish, steps=[dict(publish["steps"][0], completed_at="2026-11-20T10:04:00Z")])
        data[jobs_path(12)] = {"jobs": [publish], "total_count": 1}
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")
        self.assertEqual(report["observed_deploy_run_id"], 12)

    def test_failed_workflow_without_deploy_job_is_not_a_publication(self):
        data = fixtures()
        publisher = data[publisher_path(PUBLISHERS[0])]
        publisher["workflow_runs"].append(dict(publisher["workflow_runs"][0], id=13, conclusion="failure"))
        publisher["total_count"] = 2
        data[jobs_path(13)] = {"jobs": [], "total_count": 0}
        result, report = self.run_validator(data)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["rollback_candidate_sha"], DEPLOYED_SHA)

    def test_incorrectly_ordered_attestation_is_not_evidence(self):
        data = fixtures()
        steps = data[jobs_path(10)]["jobs"][1]["steps"]
        steps[1]["started_at"] = "2026-11-20T10:00:00Z"
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "hold")

    def test_incomplete_jobs_remain_validator_error(self):
        data = fixtures()
        data[jobs_path(10)]["total_count"] = 3
        result, report = self.run_validator(data)
        self.assert_blocked(result, report, "validator_error")
        self.assertEqual(report["validation_stage"], "resolving_deployment")

    def test_reusable_publisher_distinguishes_build_from_publish(self):
        data = fixtures()
        jobs = data[jobs_path(10)]
        publish = jobs["jobs"][0]
        publish["name"] = "deploy / publish"
        publish["steps"][0]["name"] = "Deploy canonical artifact"
        jobs["jobs"].insert(0, dict(publish, id=99, name="deploy / build", steps=[]))
        jobs["total_count"] = 3
        result, report = self.run_validator(data)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["last_successful_deploy"]["deployment_job_id"], 100)
        self.assertEqual(report["validation_status"], "verified")

    def test_verified_probe_retains_success_semantics(self):
        result, report = self.run_validator(fixtures())
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["validation_status"], "verified")
        self.assertEqual(report["rollback_candidate_sha"], DEPLOYED_SHA)
        self.assertEqual(report["post_deploy_verifier"]["run_id"], 10)
        self.assertFalse(report["automatic_rollback_allowed"])


if __name__ == "__main__":
    unittest.main()
