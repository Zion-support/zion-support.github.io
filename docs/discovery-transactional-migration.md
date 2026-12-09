# Discovery questionnaire contract migration

## Scope and publication order

This change integrates the current production questionnaire and the reviewed
transactional frontend from PR #72829 into `hero-carousel`. It replaces the
integration branch's older `dform` questionnaire with the seven explicit enum
groups already maintained on `main`. Free-text legacy answers are never mapped
to invented defaults. The old asset module remains available to other consumers
but is not attached to the migrated questionnaire.

`/discovery/` remains the Portuguese canonical route, `/pt/discovery/` is its
same-language alias, and English has the explicit `/en/discovery/` route. Spanish,
French and German retain their own routes. The root Discovery HTML mirrors the
canonical source. The localized renderer owns translation differences; the
behavioral contract is shared and checked for parity.

Integration alone does not activate mail for public participants. The isolated
Worker remains in `internal_qa` until the release coordinator verifies the
delivery evidence, enables its public mode while preserving every binding and
secret, and promotes the reviewed frontend through the normal publication flow.
Do not publish the frontend over an API still restricted to internal QA. Do not
repeat the accepted QA email or generate a new UUID to resolve uncertain delivery.

## Guarantees preserved or strengthened

| Previous guarantee | Transactional contract |
| --- | --- |
| Free online entry and optional paid follow-on work | Zero-price service schema, direct questionnaire access, no mandatory meeting or payment, plus all existing paid-claim and privacy fixtures |
| Commercial and participant copies | The browser submits only structured answers, identity, locale, UUID and challenge; the Worker fixes sender, recipients and reply address |
| Immediate report, download and manual fallback | Recommendations and the complete local text download are created before the email attempt, including offline or rejected attempts |
| Duplicate suppression | Persistent hashed request key and UUID, cross-tab Web Locks, no retry of pending/unknown requests, same UUID after a definite rejection |
| Honest acceptance wording | Success requires HTTP 202, boolean success, accepted status and the matching UUID; acceptance is distinct from inbox delivery |
| Form validity and injection resistance | Seven required enum groups, single recipient validation, escaped output and strict server-side body rebuilding, limits and Turnstile validation |
| Locale consistency and routes | Six route checks, five-language source/runtime parity, all 30 sector/challenge combinations per maintained edition and 15 resource destinations |
| Legacy route safety | Existing redirect-only checks remain active and unchanged in behavior |

The main `Discovery Mirror Guard` workflow stays enabled with the questionnaire,
locale and redirect jobs, plus offline publication-guard fixtures. Its actions
use full commit SHAs. No AGENTS instructions, required checks or approval rules
are changed. The Worker has its own existing workflow; this frontend workflow
does not claim to run server tests when that source is absent from another branch.

## Retained command entry points

- `test-discovery-delivery-contract.cjs` and `check-discovery-safe-delivery.cjs`
  now run the actual questionnaire and locale suites with mocked requests.
- `test-discovery-consistency.cjs` validates assembled questionnaires and keeps
  the homepage journey assertions.
- `render-discovery-consistency.cjs` keeps the homepage, registry and mining
  promotions; only its questionnaire precondition changes to the reviewed API
  contract, with explicit locale routes.
- `test-discovery-live.cjs` and its destination helper remain GET-only checks.
  They inspect the active questionnaire and its current map, without submitting
  a form or treating HTTP 200 as proof of production readiness.
- `prepare-pages-out.sh` retains the private-data, free-price, stub, other money
  paths and public-entry checks. Its Discovery assertions now describe the
  transactional page. The 40 original fixture scenarios remain represented,
  with 11 additional negative cases for the new contract.

## Local evidence and practical limits

Node 22.23.5 validation: 212 synthetic runtime scenarios, 15 locale scenarios,
16 static-contract tests, 51 publication fixtures and 18 isolated Worker tests.
All delivery calls are mocked. The actual canonical HTML also passes the real
publication entry functions in a disposable synthetic artifact. Source parity,
root mirror, YAML action pins and shell syntax are checked separately.

The cross-origin browser probe after publication must use an invalid name and
expect a pre-send rejection, so it proves readable CORS behavior without another
QA email. Existing CLI edge 403/1010 responses are not evidence that Worker CORS
failed and must not be worked around by weakening edge controls. Hosted CI,
Pages publication and public CORS are separate evidence from local tests.
