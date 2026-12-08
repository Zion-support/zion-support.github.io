#!/usr/bin/env python3
"""Exercise the actual weekly caller block in isolated Git repositories.

The small expression evaluator covers the boolean/equality subset used by this
gate. It is not a replacement for GitHub's workflow engine. The publication
helper is replaced only inside each temporary fixture; no remote is configured.
"""
import ast
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/ai-weekly-live-ideas-implement.yml"


def read_step():
    source = WORKFLOW.read_text()
    block = source.split("      - name: Commit and push\n", 1)[1].split("\n      - ", 1)[0]
    condition = re.search(r"^        if: (.+)$", block, re.M)
    shell = block.split("        run: |\n", 1)[1]
    return condition.group(1) if condition else "true", "\n".join(line[10:] for line in shell.splitlines())


def enabled(expression, event, auto_commit):
    source = expression.replace("&&", " and ").replace("||", " or ")
    source = re.sub(r"\btrue\b", "True", source)
    source = re.sub(r"\bfalse\b", "False", source)
    context = {"github.event_name": event, "inputs.auto_commit": auto_commit}

    def visit(node):
        if isinstance(node, ast.Constant):
            return node.value
        if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
            return context[node.value.id + "." + node.attr]
        if isinstance(node, ast.BoolOp):
            values = [bool(visit(value)) for value in node.values]
            if isinstance(node.op, ast.And):
                return all(values)
            if isinstance(node.op, ast.Or):
                return any(values)
        if isinstance(node, ast.Compare) and len(node.ops) == 1 and isinstance(node.ops[0], ast.Eq):
            return visit(node.left) == visit(node.comparators[0])
        raise ValueError("Unsupported expression node: " + type(node).__name__)

    return bool(visit(ast.parse(source, mode="eval").body))


class WeeklyCommitControlTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="zion-weekly-control-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / "repo"
        self.repo.mkdir()
        self.calls = self.root / "helper-calls.txt"
        self.output = self.root / "step-output.txt"
        self.env = dict(os.environ, GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
                        GITHUB_OUTPUT=str(self.output), PROBE_CALLS=str(self.calls))
        self.git("init", "--initial-branch=main")
        self.git("config", "user.name", "Fixture")
        self.git("config", "user.email", "fixture@example.invalid")
        for name in ("automation/tracked.txt", "app/tracked.txt"):
            path = self.repo / name
            path.parent.mkdir(exist_ok=True)
            path.write_text("initial\n")
        self.git("add", ".")
        self.git("commit", "-m", "fixture base")
        self.initial_head = self.git("rev-parse", "HEAD")
        helper = self.repo / "scripts/automation/commit-and-push-main.sh"
        helper.parent.mkdir(parents=True)
        helper.write_text('#!/usr/bin/env bash\nprintf "%s\\n" "$*" >> "$PROBE_CALLS"\nexit "${PROBE_EXIT:-0}"\n')
        self.condition, self.shell = read_step()

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.repo, env=self.env, text=True, stderr=subprocess.DEVNULL).strip()

    def run_step(self, event, auto_commit, changed=True, helper_exit=0):
        if changed:
            (self.repo / "automation/tracked.txt").write_text("changed\n")
        if not enabled(self.condition, event, auto_commit):
            return None
        return subprocess.run(["bash", "--noprofile", "--norc", "-e", "-c", self.shell],
                              cwd=self.repo, env=dict(self.env, PROBE_EXIT=str(helper_exit)),
                              capture_output=True, text=True, timeout=10)

    def assert_no_publication(self):
        self.assertFalse(self.calls.exists())
        self.assertEqual(self.git("diff", "--cached", "--name-only"), "")
        self.assertEqual(self.git("rev-parse", "HEAD"), self.initial_head)
        self.assertEqual(self.git("remote"), "")

    def test_manual_false_skips_git_staging_and_helper(self):
        self.assertIsNone(self.run_step("workflow_dispatch", False))
        self.assert_no_publication()

    def test_default_input_remains_boolean_true(self):
        block = WORKFLOW.read_text().split("      auto_commit:\n", 1)[1].split("      trigger_deploy:\n", 1)[0]
        self.assertRegex(block, r"(?m)^        default: true$")
        self.assertRegex(block, r"(?m)^        type: boolean$")

    def test_absent_input_context_defensively_fails_closed(self):
        # A normal dispatch that omits the option receives its true default.
        # None models an invalid/missing context, not that ordinary dispatch.
        self.assertIsNone(self.run_step("workflow_dispatch", None))
        self.assert_no_publication()

    def test_manual_true_calls_helper_with_existing_message(self):
        result = self.run_step("workflow_dispatch", True)
        self.assertIsNotNone(result)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.calls.read_text(), "chore(app): weekly live audit ideas and backlog apply\n")
        self.assertEqual(self.git("diff", "--cached", "--name-only"), "automation/tracked.txt")

    def test_schedule_keeps_existing_commit_path(self):
        result = self.run_step("schedule", None)
        self.assertIsNotNone(result)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(self.calls.exists())

    def test_unrelated_event_cannot_enable_helper(self):
        self.assertIsNone(self.run_step("pull_request", True))
        self.assert_no_publication()

    def test_no_changes_reports_false_without_helper(self):
        result = self.run_step("workflow_dispatch", True, changed=False)
        self.assertIsNotNone(result)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.output.read_text(), "committed=false\n")
        self.assert_no_publication()

    def test_helper_failure_is_not_reported_as_success(self):
        result = self.run_step("workflow_dispatch", True, helper_exit=23)
        self.assertIsNotNone(result)
        self.assertEqual(result.returncode, 23)
        self.assertTrue(self.calls.exists())
        self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
