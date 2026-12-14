# Controlled Git publication helpers

The historical `commit-and-push-main.sh` and `push-main-with-retry.sh` entry-point
names remain for compatibility. Their explicit publication target is
`hero-carousel`, the integration branch named in `AGENTS.md`. Neither helper
publishes to `main` or deploys the website. Promotion to main remains a separate
reviewed change subject to the repository's checks and protections.

## Rollout and compatibility

With both `ZION_AUTOMATION_TARGET_BRANCH` and `ZION_AUTOMATION_ALLOWED_PATHS`
absent, the helpers preserve the previous inactive behavior: exit zero, no Git
operations, and no publication. They accept old arguments, emit a warning, and
return an explicit `mode: legacy_noop` receipt with `published: false` and
`committed: false`. This compatibility mode prevents a helper rollout from
turning all existing schedules into new failures. A zero exit in this mode does
not indicate that any producer, commit or publication succeeded.

Providing either variable starts strict configuration validation. Partial,
empty or invalid configuration fails before Git mutation. No caller is opted
in by this change. At inspected main `c8ea5fdc465be6d8fc38a35bb11c23ce572798f0`,
44 workflow definitions execute these helpers, 43 have schedule triggers, and
15 contain `git add -A`. Those counts describe source definitions, not current
enabled status or executed runs. Migrate callers individually; do not derive an
allowlist from whatever happens to be staged.

The five generators before the commit step in Weekly Live Ideas Implement are
still no-op stubs in that inspected source. Restoring helper capability does
not restore these producers or make that workflow an operational content
pipeline. Its separate `auto_commit` control repair is tracked in PR #72817.
The larger capability/caller work remains tracked in issue #72483.

## Explicit contract

An opted-in caller must provide:

- `ZION_AUTOMATION_TARGET_BRANCH=hero-carousel`.
- `ZION_AUTOMATION_ALLOWED_PATHS` as newline-separated exact relative paths or
  directory prefixes ending in `/`. Root paths, traversal and globs are rejected.
- The normal GitHub context: `GITHUB_REPOSITORY=Zion-support/zion-support.github.io`
  and `GITHUB_EVENT_NAME` equal to `schedule` or `workflow_dispatch`.
- A checkout on the actual `hero-carousel` branch, with no ongoing Git operation,
  unstaged changes or untracked files. Commit mode accepts only explicitly staged
  allowed changes. Push mode requires an empty index.
- One identical effective fetch/push URL for origin: the Zion GitHub repository,
  or an absolute `file://` URL identifying a local bare repository for fixtures.
  URL rewrites are resolved, and multiple/divergent push URLs and mirror remotes
  are refused. Inline credentials and other remote destinations are rejected.

The commit helper takes one nonempty message. It does not stage files or set an
author identity. The push helper takes no message and publishes already prepared
allowed commits. Every outgoing commit is inspected, including paths later
reverted and both sides of a rename. Outgoing merge commits require ordinary
review. This is a path boundary, not a sensitive-content scanner: callers must
validate the actual generated content before invoking a helper.

## Behavior, conflicts and receipts

The controlled path unshallows when needed, fetches the integration head and
rebases local allowed commits. It does not autostash, force-push, move other local
branches through `rebase.updateRefs`, prune refs, or implicitly publish tags or
submodules. Existing Git operations are preserved. If its own rebase conflicts,
it aborts that rebase and leaves the local commit available for review.

Each push uses the exact immutable object ID whose complete outgoing history
was validated. The receipt records that same ID even if another local writer
moves HEAD. If a push returns an error but a fresh fetch proves that the remote
contains the exact validated candidate, publication is confirmed without a
second push. A lost acknowledgement therefore cannot produce a false no-op
receipt. Otherwise, a failed push is retried only after the integration head has changed,
with a maximum of three push attempts. A rejection without a changed remote
head fails immediately; server protections are not bypassed. Failed attempts may
leave a local unpublished commit. No success receipt is emitted for a rejected
publication.

Successful execution writes a JSON receipt to stdout. When
`COMMIT_AND_PUSH_RECORD_OUTPUT=true`, `GITHUB_OUTPUT` is opened before Git
mutation and receives the same control signals:

| Field | Meaning |
| --- | --- |
| `mode` | `legacy_noop` or `controlled` |
| `local_commit_created` | This invocation created a local commit |
| `published` | After an attempted publication, Git accepted the push or a fresh fetch proved the remote contains its validated candidate |
| `confirmation` | `push_accepted`, `remote_contains_candidate`, or `none` |
| `committed` | Compatibility signal; identical to `published` |
| `published_sha` (Actions output) | Exact accepted object ID, empty when no push occurred |
| `head_sha` (JSON) | Controlled candidate ID, or null in legacy mode |

If writing an output receipt fails after a confirmed push, the JSON result is
preserved and the command fails with a message explicitly stating that
publication succeeded. Do not infer rollback or repeat the operation blindly.
An inactive legacy call or a controlled call with no changes reports false
publication signals.

## Minimum caller migration

1. Repair and validate the producer. Establish the precise owned output paths
   and confidentiality checks before enabling publication.
2. Change that caller's checkout to `hero-carousel`, honor its manual enable/
   disable input, and stage only the agreed files. Keep write permissions scoped
   to the caller's existing needs and preserve applicable gates.
3. Add the explicit target and a fixed path allowlist, then test that caller's
   real output in an isolated Git fixture. Configure Git identity in the caller.
4. Use the `published` receipt to describe an integration-branch update. Remove
   any claim that a helper invocation alone deployed production. Follow the
   normal reviewed promotion to main and verify deployment separately.

No blanket migration, recurring schedule expansion, secret change or production
workflow dispatch accompanies this helper repair.

## Weekly smoke

The old smoke searched for literal main-push/rebase/unshallow strings in stub
files. The repaired smoke retains executable checks and tests the capabilities
directly using the real helpers and temporary local bare remotes. It exercises
publication, shallow history, rebasing, concurrent rejection/retry, conflicts,
server refusal, immutable receipts, allowlists and inactive legacy behavior.
The schedule, read-only permission and timeout are preserved; scoped PR/push
triggers run the same fixture suite. Checkout does not persist credentials.
Concurrency is separated by event and ref so a PR run cannot cancel an unrelated
scheduled smoke.

A passing smoke establishes this explicit helper contract. It does not certify
the 44 callers, the no-op generators, a production GitHub push, site deployment,
or delivery of Discovery email.
