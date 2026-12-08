#!/usr/bin/env python3
"""Opt-in, non-forcing publication to the integration branch.

Legacy entry-point names are retained for migration, but main is never a target.
This module does not stage files, enable callers, or claim producer correctness.
"""
import argparse
import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys
from urllib.parse import unquote, urlparse


TARGET = "hero-carousel"
REPOSITORY = "Zion-support/zion-support.github.io"
MAX_PUSH_ATTEMPTS = 3


class Refused(RuntimeError):
    pass


class ReceiptFailure(RuntimeError):
    pass


def git(*args, check=True):
    result = subprocess.run(["git", *args], capture_output=True, text=True)
    if check and result.returncode:
        raise Refused("Git operation failed: " + " ".join(args[:2]) + "\n" + result.stderr.strip())
    return result


def names(*args):
    return [name for name in git(*args).stdout.split("\0") if name]


def contract():
    if os.environ.get("ZION_AUTOMATION_TARGET_BRANCH") != TARGET:
        raise Refused("Set ZION_AUTOMATION_TARGET_BRANCH=hero-carousel explicitly; legacy calls and main publication are refused.")
    if os.environ.get("GITHUB_EVENT_NAME") not in ("schedule", "workflow_dispatch"):
        raise Refused("Only explicit schedule/workflow_dispatch contexts are supported.")
    if os.environ.get("GITHUB_REPOSITORY") != REPOSITORY:
        raise Refused("The repository context must be Zion-support/zion-support.github.io.")
    allowed = os.environ.get("ZION_AUTOMATION_ALLOWED_PATHS", "").splitlines()
    if not allowed or any(not item for item in allowed):
        raise Refused("Provide a nonempty newline-separated ZION_AUTOMATION_ALLOWED_PATHS allowlist.")
    for item in allowed:
        normalized = item.rstrip("/")
        parts = PurePosixPath(normalized).parts
        if (not normalized or normalized in (".", "..") or normalized != str(PurePosixPath(normalized))
                or normalized.startswith("/") or any(part in (".", "..", ".git") for part in parts)
                or any(char in item for char in "*?[]\\") or item != item.strip()):
            raise Refused("Allowlist entries must be exact relative paths or directory prefixes; no root, traversal or globs.")
    if os.environ.get("COMMIT_AND_PUSH_RECORD_OUTPUT") == "true" and not os.environ.get("GITHUB_OUTPUT"):
        raise Refused("GITHUB_OUTPUT is required when output recording is requested.")
    return allowed


def check_paths(changed, allowed):
    for name in changed:
        if not any(name == item or (item.endswith("/") and name.startswith(item)) for item in allowed):
            raise Refused("A staged or outgoing commit path is outside the explicit allowlist.")


def valid_url(value):
    if value in (f"https://github.com/{REPOSITORY}", f"https://github.com/{REPOSITORY}.git",
                 f"git@github.com:{REPOSITORY}.git", f"ssh://git@github.com/{REPOSITORY}.git"):
        return True
    parsed = urlparse(value)
    if parsed.scheme == "file" and not parsed.netloc and not parsed.query and not parsed.fragment:
        path = Path(unquote(parsed.path))
        if path.is_absolute() and path.is_dir():
            return git("--git-dir", str(path), "rev-parse", "--is-bare-repository", check=False).stdout.strip() == "true"
    return False


def check_remote():
    # get-url expands insteadOf/pushInsteadOf; --all prevents a second push URL
    # from silently creating another publication destination.
    fetch = git("remote", "get-url", "--all", "origin").stdout.splitlines()
    push = git("remote", "get-url", "--push", "--all", "origin").stdout.splitlines()
    if len(fetch) != 1 or push != fetch or not valid_url(fetch[0]):
        raise Refused("Origin must have one identical approved fetch/push URL (Zion repository or a local file:// bare fixture).")
    mirror = git("config", "--bool", "--get", "remote.origin.mirror", check=False)
    if mirror.returncode not in (0, 1) or mirror.stdout.strip() == "true":
        raise Refused("Mirror remotes are not supported.")


def operation_pending():
    for state in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "index.lock"):
        path = Path(git("rev-parse", "--git-path", state).stdout.strip())
        if path.exists():
            return True
    return False


def clean_worktree():
    if git("diff", "--quiet", check=False).returncode != 0:
        raise Refused("Unstaged tracked changes must be resolved before publication.")
    if names("ls-files", "--others", "--exclude-standard", "-z"):
        raise Refused("Untracked files must be explicitly staged or ignored before publication.")


def fetch_target():
    check_remote()
    if git("rev-parse", "--is-shallow-repository").stdout.strip() == "true":
        git("fetch", "--unshallow", "--no-tags", "--no-prune", "--no-prune-tags", "--recurse-submodules=no", "origin", TARGET)
    git("fetch", "--no-tags", "--no-prune", "--no-prune-tags", "--recurse-submodules=no", "origin", f"refs/heads/{TARGET}:refs/remotes/origin/{TARGET}")
    return git("rev-parse", f"refs/remotes/origin/{TARGET}").stdout.strip()


def check_history(remote_head, candidate, allowed):
    if git("merge-base", remote_head, candidate, check=False).returncode:
        raise Refused("Local and integration histories must share an ancestor.")
    commits = git("rev-list", "--reverse", f"{remote_head}..{candidate}").stdout.splitlines()
    if git("rev-list", "--min-parents=2", f"{remote_head}..{candidate}").stdout.strip():
        raise Refused("Outgoing merge commits require the normal review process.")
    # Inspect every outgoing commit, not its net diff: a later revert must not
    # conceal a disallowed file already present in the published history.
    for commit in commits:
        check_paths(names("diff-tree", "--root", "--no-commit-id", "--name-only", "--no-renames", "-r", "-z", commit), allowed)
    return commits


def rebase_onto(remote_head):
    if operation_pending():
        raise Refused("A Git operation is already pending; refusing to alter it.")
    result = git("rebase", "--no-update-refs", "--no-autostash", remote_head, check=False)
    if result.returncode:
        # No pre-existing rebase was permitted; abort only our own operation.
        if any(Path(git("rev-parse", "--git-path", state).stdout.strip()).exists()
               for state in ("rebase-merge", "rebase-apply")):
            aborted = git("rebase", "--abort", check=False)
            if aborted.returncode:
                raise Refused("Rebase failed and abort also failed; preserve the checkout for manual recovery.")
        raise Refused("Rebase failed; no push was attempted for this state.\n" + result.stderr.strip())


def publish(mode, message, allowed):
    if git("symbolic-ref", "--quiet", "--short", "HEAD", check=False).stdout.strip() != TARGET:
        raise Refused("The checked-out branch must be hero-carousel; detached HEAD and main are refused.")
    if operation_pending():
        raise Refused("A Git operation is already pending; refusing to alter it.")
    check_remote()
    clean_worktree()
    staged = names("diff", "--cached", "--name-only", "--no-renames", "-z")
    check_paths(staged, allowed)
    if mode == "push" and staged:
        raise Refused("The push entry point requires an empty index.")
    if mode == "commit" and not staged:
        return {"local_commit_created": False, "published": False, "head_sha": git("rev-parse", "HEAD").stdout.strip()}

    remote_head = fetch_target()
    check_history(remote_head, git("rev-parse", "HEAD").stdout.strip(), allowed)
    local_created = False
    if mode == "commit":
        git("commit", "-m", message)
        local_created = True
        clean_worktree()
        check_history(remote_head, git("rev-parse", "HEAD").stdout.strip(), allowed)

    for attempt in range(MAX_PUSH_ATTEMPTS):
        check_history(remote_head, git("rev-parse", "HEAD").stdout.strip(), allowed)
        rebase_onto(remote_head)
        clean_worktree()
        candidate = git("rev-parse", "HEAD").stdout.strip()
        outgoing = check_history(remote_head, candidate, allowed)
        if not outgoing:
            return {"local_commit_created": local_created, "published": False, "head_sha": candidate}
        check_remote()
        # Explicit refspec, no force, no incidental tags or submodule pushes.
        pushed = git("push", "--porcelain", "--no-follow-tags", "--recurse-submodules=no", "origin",
                     f"{candidate}:refs/heads/{TARGET}", check=False)
        if pushed.returncode == 0:
            return {"local_commit_created": local_created, "published": True, "head_sha": candidate,
                    "confirmation": "push_accepted"}
        try:
            refreshed = fetch_target()
        except Refused as exc:
            raise Refused("Remote confirmation failed after a push error; publication status is uncertain. Preserve candidate " + candidate + ". " + str(exc)) from exc
        contained = git("merge-base", "--is-ancestor", candidate, refreshed, check=False)
        if contained.returncode == 0:
            # A lost acknowledgement must not turn positive remote evidence
            # into a false no-op receipt or an unnecessary second push.
            return {"local_commit_created": local_created, "published": True, "head_sha": candidate,
                    "confirmation": "remote_contains_candidate"}
        if contained.returncode != 1:
            raise Refused("Could not verify the candidate after a push error; publication status is uncertain.")
        if refreshed == remote_head:
            raise Refused("Push was rejected without an integration-head change; refusing to retry or bypass the rejection. Local commits remain available.")
        remote_head = refreshed
        if attempt + 1 == MAX_PUSH_ATTEMPTS:
            raise Refused("Concurrent updates exhausted the three-attempt limit. No force push was used; local commits remain available.")
    raise AssertionError("Unreachable publication state")


def record_result(result, output):
    # Preserve the confirmed result even if the Actions output file later fails.
    result = {**result, "committed": result["published"], "confirmation": result.get("confirmation", "none")}
    try:
        print(json.dumps(result, sort_keys=True), flush=True)
        if output:
            output.write("mode=" + result["mode"] + "\n")
            output.write("local_commit_created=" + str(result["local_commit_created"]).lower() + "\n")
            output.write("published=" + str(result["published"]).lower() + "\n")
            output.write("confirmation=" + result["confirmation"] + "\n")
            # Compatibility signal for the downstream deployment step: true
            # only after Git confirms the immutable candidate was pushed.
            output.write("committed=" + str(result["published"]).lower() + "\n")
            output.write("published_sha=" + (result["head_sha"] if result["published"] else "") + "\n")
            output.flush()
    except OSError as exc:
        fact = ("Publication succeeded for " + result["head_sha"] if result["published"]
                else "No publication was performed")
        raise ReceiptFailure(fact + "; recording the result failed. Do not infer remote rollback. " + str(exc)) from exc


def output_file():
    if os.environ.get("COMMIT_AND_PUSH_RECORD_OUTPUT") == "true":
        path = os.environ.get("GITHUB_OUTPUT")
        if not path:
            raise Refused("GITHUB_OUTPUT is required when output recording is requested.")
        return open(path, "a", encoding="utf-8", buffering=1)
    return None


def main():
    # Preserve old callers as observable inactive no-ops, including legacy
    # arguments. A partial/empty opt-in never falls back to this mode.
    legacy = all(name not in os.environ for name in
                 ("ZION_AUTOMATION_TARGET_BRANCH", "ZION_AUTOMATION_ALLOWED_PATHS"))
    if legacy:
        output = output_file()
        try:
            print("::warning::Legacy helper mode is inactive: no Git operation or publication was performed. Migrate checkout, target and owned-path allowlist explicitly.", file=sys.stderr)
            record_result({"mode": "legacy_noop", "local_commit_created": False,
                           "published": False, "head_sha": None}, output)
        finally:
            if output:
                try:
                    output.close()
                except OSError:
                    pass
        return
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("commit", "push"))
    parser.add_argument("message", nargs="?")
    args = parser.parse_args()
    if (args.mode == "commit" and not args.message) or (args.mode == "push" and args.message is not None):
        raise Refused("Commit mode requires exactly one nonempty message; push mode accepts no message.")
    allowed = contract()
    # Open before Git mutation so a missing/unwritable destination cannot turn
    # a successful publication into a misleading pre-publication refusal.
    output = output_file()
    try:
        top = git("rev-parse", "--show-toplevel").stdout.strip()
        os.chdir(top)
        result = {"mode": "controlled", **publish(args.mode, args.message, allowed)}
        record_result(result, output)
    finally:
        if output:
            try:
                output.close()
            except OSError:
                pass


if __name__ == "__main__":
    try:
        main()
    except ReceiptFailure as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(1)
    except (Refused, OSError, UnicodeError) as exc:
        print("Controlled Git publication stopped: " + str(exc), file=sys.stderr)
        raise SystemExit(1)
