#!/usr/bin/env python3
"""Real Git behavior tests; every destination is a temporary file:// bare repo."""
import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / "scripts/automation"
BRANCH = "hero-carousel"


class ControlledPublishTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="zion-controlled-git-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.remote = self.root / "remote.git"
        self.seed = self.root / "seed"
        self.work = self.root / "work"
        self.output = self.root / "outputs.txt"
        self.env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        self.env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
                        GITHUB_REPOSITORY="Zion-support/zion-support.github.io",
                        GITHUB_EVENT_NAME="workflow_dispatch", ZION_AUTOMATION_TARGET_BRANCH=BRANCH,
                        ZION_AUTOMATION_ALLOWED_PATHS="allowed/", COMMIT_AND_PUSH_RECORD_OUTPUT="true",
                        GITHUB_OUTPUT=str(self.output))
        self.command(self.root, "git", "init", "--bare", "--initial-branch=" + BRANCH, str(self.remote))
        self.command(self.root, "git", "init", "--initial-branch=" + BRANCH, str(self.seed))
        self.configure(self.seed)
        for name in ("allowed/report.txt", "outside/private.txt"):
            path = self.seed / name
            path.parent.mkdir(exist_ok=True)
            path.write_text("base\n")
        self.git(self.seed, "add", ".")
        self.git(self.seed, "commit", "-m", "fixture base")
        (self.seed / "allowed/report.txt").write_text("initial\n")
        self.git(self.seed, "commit", "-am", "second fixture revision")
        self.git(self.seed, "remote", "add", "origin", self.remote.as_uri())
        self.git(self.seed, "push", "origin", BRANCH)
        self.command(self.root, "git", "clone", "--branch", BRANCH, self.remote.as_uri(), str(self.work))
        self.configure(self.work)

    def command(self, cwd, *args, check=True):
        result = subprocess.run(args, cwd=cwd, env=self.env, capture_output=True, text=True, timeout=20)
        if check and result.returncode:
            self.fail("Fixture command failed: " + repr(args) + "\n" + result.stderr)
        return result

    def git(self, cwd, *args):
        return self.command(cwd, "git", *args).stdout.strip()

    def configure(self, repo):
        self.git(repo, "config", "user.name", "Fixture")
        self.git(repo, "config", "user.email", "fixture@example.invalid")

    def stage(self, name="allowed/report.txt", text="local change\n"):
        (self.work / name).write_text(text)
        self.git(self.work, "add", "--", name)

    def invoke(self, mode="commit", overrides=None):
        env = dict(self.env)
        for name, value in (overrides or {}).items():
            if value is None:
                env.pop(name, None)
            else:
                env[name] = value
        script = "commit-and-push-main.sh" if mode == "commit" else "push-main-with-retry.sh"
        args = ["bash", str(SCRIPTS / script)]
        if mode == "commit":
            args.append("fixture controlled publication")
        return subprocess.run(args, cwd=self.work, env=env, capture_output=True, text=True, timeout=30)

    def remote_head(self):
        return self.git(self.remote, "rev-parse", "refs/heads/" + BRANCH)

    def snapshot(self):
        index = Path(self.git(self.work, "rev-parse", "--git-path", "index"))
        if not index.is_absolute():
            index = self.work / index
        return (self.git(self.work, "rev-parse", "HEAD"), self.remote_head(),
                hashlib.sha256(index.read_bytes()).hexdigest(), self.git(self.work, "diff", "--cached"))

    def assert_refused_unchanged(self, result, before):
        self.assertNotEqual(result.returncode, 0, result.stdout)
        self.assertEqual(self.snapshot(), before)
        self.assertFalse(self.output.exists() and self.output.read_text())

    def test_legacy_calls_and_invalid_contexts_refuse_before_mutation(self):
        self.stage()
        for override in ({"ZION_AUTOMATION_TARGET_BRANCH": None},
                         {"ZION_AUTOMATION_TARGET_BRANCH": "main"},
                         {"GITHUB_EVENT_NAME": "pull_request"},
                         {"GITHUB_REPOSITORY": "someone/else"},
                         {"ZION_AUTOMATION_ALLOWED_PATHS": None},
                         {"ZION_AUTOMATION_ALLOWED_PATHS": "../"},
                         {"ZION_AUTOMATION_ALLOWED_PATHS": "./"}):
            with self.subTest(override=override):
                before = self.snapshot()
                self.assert_refused_unchanged(self.invoke(overrides=override), before)

    def test_unconfigured_legacy_mode_is_observable_and_never_calls_git(self):
        probe = self.root / "probe"
        probe.mkdir()
        called = self.root / "git-was-called"
        (probe / "git").write_text("#!/bin/sh\ntouch " + shlex.quote(str(called)) + "\nexit 97\n")
        (probe / "git").chmod(0o755)
        env = dict(self.env, PATH=str(probe) + os.pathsep + self.env["PATH"])
        env.pop("ZION_AUTOMATION_TARGET_BRANCH")
        env.pop("ZION_AUTOMATION_ALLOWED_PATHS")
        for script in ("commit-and-push-main.sh", "push-main-with-retry.sh"):
            with self.subTest(script=script):
                result = subprocess.run(["bash", str(SCRIPTS / script), "--old-option"],
                                        cwd=self.root, env=env, capture_output=True, text=True, timeout=10)
                self.assertEqual(result.returncode, 0, result.stderr)
                receipt = json.loads(result.stdout)
                self.assertEqual(receipt["mode"], "legacy_noop")
                self.assertFalse(receipt["published"])
                self.assertFalse(receipt["committed"])
                self.assertIn("Legacy helper mode is inactive", result.stderr)
                self.assertFalse(called.exists())
        self.assertIn("committed=false\n", self.output.read_text())

    def test_explicit_empty_opt_in_does_not_fall_back_to_legacy(self):
        self.stage()
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(overrides={"ZION_AUTOMATION_TARGET_BRANCH": "",
                                                           "ZION_AUTOMATION_ALLOWED_PATHS": ""}), before)

    def test_main_checkout_refuses_even_with_explicit_target(self):
        self.git(self.work, "checkout", "-b", "main")
        self.stage()
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)

    def test_detached_checkout_refuses(self):
        self.git(self.work, "checkout", "--detach")
        self.stage()
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)

    def test_unsafe_url_is_refused_without_exposing_credentials(self):
        self.git(self.work, "remote", "set-url", "origin", "https://user:SECRET_SENTINEL@example.invalid/repo")
        self.stage()
        before = self.snapshot()
        result = self.invoke()
        self.assert_refused_unchanged(result, before)
        self.assertNotIn("SECRET_SENTINEL", result.stdout + result.stderr)

    def test_divergent_and_multiple_push_urls_refuse(self):
        other = self.root / "other.git"
        self.command(self.root, "git", "init", "--bare", str(other))
        self.stage()
        self.git(self.work, "config", "remote.origin.pushurl", other.as_uri())
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)
        self.git(self.work, "config", "--add", "remote.origin.pushurl", self.remote.as_uri())
        self.assert_refused_unchanged(self.invoke(), before)

    def test_staged_outside_path_and_rename_origin_are_checked(self):
        self.git(self.work, "mv", "outside/private.txt", "allowed/moved.txt")
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)

    def test_all_commits_are_checked_even_when_later_reverted(self):
        self.stage("outside/private.txt", "disallowed history\n")
        self.git(self.work, "commit", "-m", "outside allowlist")
        self.git(self.work, "revert", "--no-edit", "HEAD")
        self.assertEqual(self.git(self.work, "diff", "origin/" + BRANCH, "HEAD"), "")
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke("push"), before)

    def test_unstaged_and_untracked_files_refuse(self):
        self.stage()
        (self.work / "outside/private.txt").write_text("unstaged\n")
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)
        self.git(self.work, "restore", "outside/private.txt")
        (self.work / "unknown.txt").write_text("untracked\n")
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)

    def test_existing_git_operation_is_preserved(self):
        self.stage()
        merge_head = self.work / self.git(self.work, "rev-parse", "--git-path", "MERGE_HEAD")
        merge_head.write_text(self.git(self.work, "rev-parse", "HEAD") + "\n")
        before = self.snapshot()
        self.assert_refused_unchanged(self.invoke(), before)
        self.assertTrue(merge_head.exists())

    def test_commit_publishes_only_to_integration_and_emits_receipt(self):
        self.stage()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        receipt = json.loads(result.stdout)
        self.assertTrue(receipt["local_commit_created"])
        self.assertTrue(receipt["published"])
        self.assertEqual(receipt["confirmation"], "push_accepted")
        self.assertEqual(receipt["head_sha"], self.remote_head())
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":allowed/report.txt"), "local change")
        self.assertIn("committed=true\n", self.output.read_text())
        self.assertIn("published=true\n", self.output.read_text())
        self.assertEqual(self.git(self.remote, "for-each-ref", "--format=%(refname)", "refs/heads"), "refs/heads/" + BRANCH)

    def test_missing_output_parent_is_rejected_before_git_mutation(self):
        self.stage()
        before = self.snapshot()
        result = self.invoke(overrides={"GITHUB_OUTPUT": str(self.root / "absent/outputs.txt")})
        self.assert_refused_unchanged(result, before)

    @unittest.skipUnless(Path("/dev/full").exists(), "requires the Linux full device")
    def test_late_output_failure_preserves_confirmed_publication_receipt(self):
        self.stage()
        result = self.invoke(overrides={"GITHUB_OUTPUT": "/dev/full"})
        self.assertNotEqual(result.returncode, 0)
        receipt = json.loads(result.stdout)
        self.assertTrue(receipt["published"])
        self.assertEqual(receipt["head_sha"], self.remote_head())
        self.assertIn("Publication succeeded for", result.stderr)
        self.assertNotIn("publication refused", result.stderr)

    def test_pre_push_head_change_cannot_corrupt_the_receipt(self):
        hook = self.work / ".git/hooks/pre-push"
        hook.write_text("#!/bin/sh\ngit commit --allow-empty -m 'hook moved local HEAD'\n")
        hook.chmod(0o755)
        self.stage()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        receipt = json.loads(result.stdout)
        self.assertEqual(receipt["head_sha"], self.remote_head())
        self.assertNotEqual(receipt["head_sha"], self.git(self.work, "rev-parse", "HEAD"))

    def test_concurrent_unvalidated_head_cannot_be_published(self):
        real_git = shutil.which("git")
        probe = self.root / "concurrent-probe"
        probe.mkdir()
        marker = self.root / "concurrent-writer-ran"
        script = "#!/bin/sh\nset -e\nif [ \"$1\" = push ] && [ ! -e " + shlex.quote(str(marker)) + " ]; then\n"
        script += "  touch " + shlex.quote(str(marker)) + "\n"
        script += "  printf 'UNVALIDATED\\n' > " + shlex.quote(str(self.work / "outside/private.txt")) + "\n"
        for args in (("add", "outside/private.txt"), ("commit", "-m", "concurrent unvalidated commit")):
            script += "  " + shlex.quote(real_git) + " -C " + shlex.quote(str(self.work)) + " " + " ".join(map(shlex.quote, args)) + "\n"
        script += "fi\nexec " + shlex.quote(real_git) + ' "$@"\n'
        (probe / "git").write_text(script)
        (probe / "git").chmod(0o755)
        self.stage()
        result = self.invoke(overrides={"PATH": str(probe) + os.pathsep + self.env["PATH"]})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(marker.exists())
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":outside/private.txt"), "base")
        self.assertEqual(json.loads(result.stdout)["head_sha"], self.remote_head())
        self.assertNotEqual(self.remote_head(), self.git(self.work, "rev-parse", "HEAD"))

    def test_push_entry_point_publishes_existing_allowed_commit(self):
        self.stage()
        self.git(self.work, "commit", "-m", "prepared change")
        result = self.invoke("push", {"GITHUB_EVENT_NAME": "schedule"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)["local_commit_created"], False)
        self.assertEqual(self.remote_head(), self.git(self.work, "rev-parse", "HEAD"))

    def test_lost_push_acknowledgement_uses_remote_proof_without_retry(self):
        real_git = shutil.which("git")
        probe = self.root / "lost-ack-probe"
        probe.mkdir()
        count = self.root / "push-attempts.txt"
        script = "#!/bin/sh\nif [ \"$1\" = push ]; then\n"
        script += "  printf 'attempt\\n' >> " + shlex.quote(str(count)) + "\n"
        script += "  " + shlex.quote(real_git) + ' "$@"\n'
        script += "  push_status=$?\n  if [ $push_status -eq 0 ]; then exit 75; fi\n  exit $push_status\nfi\n"
        script += "exec " + shlex.quote(real_git) + ' "$@"\n'
        (probe / "git").write_text(script)
        (probe / "git").chmod(0o755)
        self.stage()
        result = self.invoke(overrides={"PATH": str(probe) + os.pathsep + self.env["PATH"]})
        self.assertEqual(result.returncode, 0, result.stderr)
        receipt = json.loads(result.stdout)
        self.assertTrue(receipt["published"])
        self.assertEqual(receipt["confirmation"], "remote_contains_candidate")
        self.assertEqual(receipt["head_sha"], self.remote_head())
        self.assertEqual(count.read_text().splitlines(), ["attempt"])
        self.assertIn("confirmation=remote_contains_candidate\n", self.output.read_text())

    def test_no_staged_changes_is_an_explicit_noop(self):
        before = self.snapshot()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(json.loads(result.stdout)["published"])
        self.assertEqual(before, self.snapshot())
        self.assertIn("committed=false\n", self.output.read_text())

    def test_shallow_clone_is_unshallowed_before_publishing(self):
        shallow = self.root / "shallow"
        self.command(self.root, "git", "clone", "--depth", "1", "--branch", BRANCH, self.remote.as_uri(), str(shallow))
        self.work = shallow
        self.configure(self.work)
        self.assertEqual(self.git(self.work, "rev-parse", "--is-shallow-repository"), "true")
        self.stage()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.work, "rev-parse", "--is-shallow-repository"), "false")
        self.assertEqual(self.remote_head(), self.git(self.work, "rev-parse", "HEAD"))

    def advance_remote(self, name="remote.txt", text="remote update\n"):
        (self.seed / name).write_text(text)
        self.git(self.seed, "add", "--", name)
        self.git(self.seed, "commit", "-m", "concurrent update")
        self.git(self.seed, "push", "origin", BRANCH)

    def test_remote_update_is_rebased_and_preserved(self):
        self.stage()
        self.advance_remote()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":remote.txt"), "remote update")
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":allowed/report.txt"), "local change")

    def test_rebase_update_refs_configuration_cannot_move_other_branches(self):
        self.stage()
        self.git(self.work, "commit", "-m", "prepared integration change")
        before = self.git(self.work, "rev-parse", "HEAD")
        self.git(self.work, "branch", "keep-this-local", before)
        self.git(self.work, "config", "rebase.updateRefs", "true")
        self.advance_remote()
        result = self.invoke("push")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.work, "rev-parse", "keep-this-local"), before)
        self.assertNotEqual(self.remote_head(), before)

    def test_conflict_aborts_only_own_rebase_and_preserves_local_commit(self):
        self.stage()
        self.advance_remote("allowed/report.txt", "remote conflicting value\n")
        remote_before = self.remote_head()
        result = self.invoke()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Rebase failed", result.stderr)
        self.assertEqual(remote_before, self.remote_head())
        self.assertEqual(self.git(self.work, "log", "-1", "--format=%s"), "fixture controlled publication")
        self.assertEqual((self.work / "allowed/report.txt").read_text(), "local change\n")
        self.assertEqual(self.git(self.work, "status", "--porcelain"), "")
        self.assertFalse((self.work / ".git/rebase-merge").exists())
        self.assertFalse(self.output.exists() and self.output.read_text())

    def test_server_rejection_without_new_remote_commit_is_not_retried(self):
        count = self.root / "rejections.txt"
        hook = self.remote / "hooks/pre-receive"
        hook.write_text("#!/bin/sh\nprintf 'rejected\\n' >> " + shlex.quote(str(count)) + "\nexit 1\n")
        hook.chmod(0o755)
        self.stage()
        remote_before = self.remote_head()
        result = self.invoke()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("refusing to retry", result.stderr)
        self.assertEqual(count.read_text().splitlines(), ["rejected"])
        self.assertEqual(self.remote_head(), remote_before)
        self.assertFalse(self.output.exists() and self.output.read_text())

    def race_hook(self, every_attempt=False):
        count = self.root / "races.txt"
        hook = self.work / ".git/hooks/pre-push"
        script = "#!/bin/sh\nset -e\nprintf 'attempt\\n' >> " + shlex.quote(str(count)) + "\n"
        if not every_attempt:
            script += "if [ $(wc -l < " + shlex.quote(str(count)) + ") -gt 1 ]; then exit 0; fi\n"
        script += "printf 'remote race\\n' >> " + shlex.quote(str(self.seed / "races.txt")) + "\n"
        for args in (("add", "races.txt"), ("commit", "-m", "racing update"), ("push", "origin", BRANCH)):
            script += "git -C " + shlex.quote(str(self.seed)) + " " + " ".join(map(shlex.quote, args)) + "\n"
        hook.write_text(script)
        hook.chmod(0o755)
        return count

    def test_concurrent_push_retries_after_refresh_and_preserves_both_changes(self):
        count = self.race_hook()
        self.stage()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(count.read_text().splitlines()), 2)
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":races.txt"), "remote race")
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":allowed/report.txt"), "local change")

    def test_concurrent_push_retries_are_bounded(self):
        count = self.race_hook(every_attempt=True)
        self.stage()
        result = self.invoke()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("three-attempt limit", result.stderr)
        self.assertEqual(len(count.read_text().splitlines()), 3)
        self.assertEqual(self.git(self.remote, "show", BRANCH + ":allowed/report.txt"), "initial")
        self.assertFalse(self.output.exists() and self.output.read_text())

    def test_follow_tags_configuration_cannot_publish_extra_refs(self):
        self.git(self.work, "config", "push.followTags", "true")
        self.git(self.work, "tag", "-a", "must-stay-local", "-m", "fixture tag")
        self.stage()
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.git(self.remote, "for-each-ref", "refs/tags"), "")


if __name__ == "__main__":
    unittest.main()
