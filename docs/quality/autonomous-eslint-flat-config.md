# Autonomous ESLint configuration

The Custom ESLint workflow continues to load `.eslintrc-autonomous.cjs` with its
existing `-c` argument and zero-warning threshold. The file now exports a flat
configuration array, as required by the installed ESLint 10. The workflow uses
Node.js 22 and runs the configuration, reporting and workflow regression suites
after `npm ci` and before the repository lint scan. A failing regression fails
the job. The package lock and warning threshold are unchanged.

## What the repair preserves

- Error-level checks for eval, the Function constructor, HTML sinks, asynchronous
  rejection handling, explicit any, naming, and missing braces.
- The installed TypeScript recommended rules and Next core-web-vitals rules.
- Warning-level console, complexity, magic-number, and unused-variable/import
  checks. The workflow still fails on warnings. One maintained TypeScript rule
  covers both unused imports and variables instead of referencing an undeclared
  unused-imports plugin. Underscore-prefixed imports and variables are still
  checked; the existing underscore-argument exception remains.
- Existing TypeScript test exceptions for console and explicit any.
- The main site's existing disabled no-html-link-for-pages rule. In this tree,
  the upstream rule also throws while building a regular expression for generated
  slugs containing a literal opening parenthesis. Other Next rules remain enabled.

The old next/core-web-vitals extends entry referred to eslint-config-next, which
is not installed or declared in this repository. This repair uses the installed
@next/eslint-plugin-next, consistent with the established base configuration; it
does not claim to restore a separate React/hooks/import preset that was absent.

The unsupported ignoreRestParams/ignoreRestArrays options are replaced by the
installed rule's supported `ignoreRestArgs: false`. CommonJS files are parsed as
CommonJS; their require calls remain valid module syntax.

Fixed ESLint plugin and rule identifiers have line-scoped naming-convention suppressions explaining their API contract. Source naming checks retain their selectors, with the narrow route-component exception documented below. The complexity limit remains 20.

The configured naming selectors do not filter by inferred types. These checks
therefore do not require `parserOptions.project`, which would construct the full
generated TypeScript program and reject files excluded from that program.
Type-checking remains a separate compiler gate.

To preserve legacy eslintrc scope, global ignores exclude dotfiles and dot
folders while retaining the conventional `.eslintrc.*` exception. The active
`.eslintrc-autonomous.cjs` is explicitly included for self-lint. These
compatibility patterns precede the existing explicit ignores, so directory and
automation exclusions keep their precedence. The committed Next.js chunks
in `_next/static/chunks/` and the vendored Go module cache in `go/pkg/mod/` are
excluded. The workflow still scans from the repository root. Regression cases
verify hidden paths, application source and active configuration paths. See the
[ESLint ignore migration guidance](https://eslint.org/docs/latest/use/configure/migration-guide#ignore-files)
and [legacy default ignore rules](https://eslint.org/docs/latest/use/migrating-to-7.0.0#default-ignore-patterns-have-changed).

## Local guards

`eslint-rules/autonomous.cjs` registers the previously missing guards under the
`zion-autonomous` namespace.

The HTML guard flags direct innerHTML/outerHTML assignments, insertAdjacentHTML,
and React dangerouslySetInnerHTML attributes. It also flags a sink passed a
function named sanitize: a name alone does not prove sanitization. Reads,
textContent, ordinary JSX, and inert object data are allowed. A reviewed exception
must be narrow and document the actual data boundary; this is not a complete
cross-site-scripting proof.

The async guard requires awaited work and for-await iteration to have a catch in
the same function or a terminal rejection handler. It distinguishes try/catch
from try/finally, does not treat an outer function's catch as protecting a nested
async callback, and flags visible floating promise chains, global fetch/Promise
calls, and calls to locally declared async functions. Returning a promise
transfers handling to the caller. A synchronous try or a void expression does
not handle an unawaited promise rejection.

Evidently non-callable rejection handlers, including object, array and binary expressions, do not count as rejection handling.

These are syntax checks, not whole-program promise analysis. Indirect aliases,
stored promises, arbitrary imported function return types, dynamic HTML sinks,
and handler implementations need additional review or a separately provisioned
type-aware analysis. The guard does not claim that every promise or HTML sink is
provably safe.

## Verification

Run `node --test tests/ci/test_autonomous_eslint.cjs` from the repository root.
The suite contains positive and negative behavior cases plus production-config
checks for rule registration, actual errors, unused imports/variables, and test
exceptions. It uses the installed ESLint and TypeScript parser, with no permissive
parser stubs and no network or email calls.

The suite also lints this configuration and its own source with zero errors and warnings. Its asynchronous tests return their ESLint promise chains to `node:test`, so rejected operations and failed assertions fail the test.

A passing regression suite proves the configuration and these documented checks
work. It does not mean all repository source files meet the policy. The unchanged
workflow must still report and fail for real violations; do not hide them by
changing its warning threshold or replacing commands with success placeholders.

## Next route component name

The current source scan flags the framework's default-exported `Page` function
as a camelCase violation. React component names begin with a capital letter, and
Next's documented App Router example uses `export default function Page` in
`app/**/page.tsx`. Renaming those components to satisfy a universal helper-function
convention is inappropriate.

The PascalCase selector covers `Page` in `app/**/page.tsx` and also covers
`ServicePage` in `app/services/**/page.tsx`. The paired
`zion-autonomous/page-component-name` AST guard requires the function to be the
module's default export, either directly or through a separate default reference
to the same top-level declaration. Helpers with these names still fail. Other
function names, variables, quoted data keys and body rules retain their checks.

Regression cases exercise both default-export forms and the rejection boundaries,
including invalid JSX and body violations. This narrow convention repair is not a
general React naming policy and does not certify the repository's remaining lint.

Sources: [React component naming](https://react.dev/learn/your-first-component#step-2-define-the-function),
[Next App Router page convention](https://nextjs.org/docs/app/api-reference/file-conventions/page),
and [naming-convention selectors](https://typescript-eslint.io/rules/naming-convention/).

References: [ESLint migration guide](https://eslint.org/docs/latest/use/configure/migration-guide),
[custom-rule API](https://eslint.org/docs/latest/extend/custom-rules), and
[TypeScript unused-variable rule](https://typescript-eslint.io/rules/no-unused-vars/).


## Reconciliation with current CI

The bounded complete-tree checkout and honest exit gate merged in #72123 are retained verbatim. The checkout uses depth 1 without persisted credentials; the source lint command, captured exit status and literal-zero final gate keep their main-branch behavior. The current consolidated notification handler and its paginated issue lookup are preserved. It reads ESLint file results and nested messages with valid JavaScript. Public summaries contain only aggregate error/warning counts and a workflow link, never source, file paths or diagnostic text. Missing/invalid reports and execution failures are distinguished from lint findings; no passing result is inferred from an empty failed report. Reporting fixtures run alongside the configuration and route-name regressions. No publisher, branch protection, compiler options or application files are changed.

The workflow also requires `tests/ci/test_custom_eslint_workflow.cjs`. These
cases compile and execute the actual YAML notification handler with synthetic
reports and mocked GitHub/file capabilities. They cover nested diagnostics,
warnings, invalid/missing reports, configuration failures, missing exit status,
private-detail exclusion, existing-issue deduplication, API failure propagation,
and mandatory CI wiring. A pull request sharing the incident title does not hide
an issue, and a failure after successful lint is not described as a lint violation.
They make no outbound calls. A TypeScript annotation in the JavaScript handler
fails this regression instead of being discovered only after source lint fails.

Run all three suites together with the command in the workflow's
`Test autonomous lint configuration and reporting` step. They validate configuration
and reporting behavior, not repository-wide lint compliance or production readiness.

The 13 offline checkout/status regressions from #72123 run unchanged against this
workflow. They verify complete current-tree checkout, exact base comparisons,
status 0/1/2 propagation, and rejection of missing or malformed status. These tests
remain independent of the configuration/reporting/handler regression cases.
