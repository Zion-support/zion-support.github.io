# Discovery delivery service

This isolated Worker sends the free Discovery report to the participant, with copies to
`commercial@ziontechgroup.com` and `sdm@ziontechgroup.com`. It does not change the existing `ziontechgroup`
asset Worker, the main site's DNS, or the GitHub Pages publishing pipeline.

The initial configuration is **`internal_qa`**. Only participants with a
`@ziontechgroup.com` address can receive mail in this mode. Public frontend
activation is a separate reviewed release. An API success means Resend accepted
the request; it does not prove that any intended recipient received it.

## Request and email contract

`POST https://discovery-api.ziontechgroup.com/v1/discovery`, JSON, maximum 8 KiB:

```json
{
  "name": "Example Visitor",
  "email": "person@example.com",
  "locale": "pt",
  "requestId": "874466f4-71da-4cf6-86a3-a26c5aee2d2f",
  "turnstileToken": "TOKEN_FROM_THE_REAL_WIDGET",
  "industry": "finance",
  "challenge": "costs",
  "size": "1-10",
  "speed": "days",
  "aiuse": "none",
  "outcome": "save-time",
  "deploy": "saas"
}
```

The seven answer enums and the recommendation catalog live in `report.mjs`.
Supported locales: `pt`, `en`, `es`, `fr`, `de`. Extra fields are rejected,
including `results`, `_cc`, `_subject`, HTML, attachments and arbitrary links.
The server rebuilds the report from the approved catalog, fixes the sender to
`Zion Tech Group <noreply@ziontechgroup.com>`, the reply address to Commercial,
and CC to Commercial and SDM. If the participant is either internal mailbox,
that address is omitted from CC so every intended address occurs only once. There is no mailing list enrollment or paid order.

Responses:

| HTTP | Status | Meaning |
| --- | --- | --- |
| 202 | `accepted`, `success: true` | Provider accepted a message with a valid ID. No inbox-delivery assertion. |
| 400/403/413/415/429/503 | `rejected`, `success: false` | No email send was attempted in this attempt. This does not resolve a previous uncertain attempt with the same UUID. |
| 502 | `unknown`, `success: null` | An email send may have been accepted. Preserve the request ID and do not automatically resend. |

The client creates a cryptographically random UUID once per logical submission.
Resend receives `Idempotency-Key: zion-discovery/v1/<requestId>`. Its documented
24-hour window prevents duplicate provider sends for an identical request.
Changing the email/report while keeping an ID is not a valid retry. The body
is deterministic, excluding Turnstile tokens, current timestamps and random
values. The service never retries an upstream send automatically.
If a previous attempt was uncertain, a later rejected challenge does not prove
the earlier message was unsent. Keep that original uncertainty and UUID; do not
create a new ID merely to get around a failed retry.

## Abuse controls and data handling

- A real Turnstile token is validated server side for action `discovery` and
  the exact allowed origin hostname. No test key or bypass route exists.
- CORS allows the Zion apex, www and API origins. CORS is not authentication;
  server-side challenge validation remains mandatory.
- Cloudflare rate bindings limit IP requests to 5/minute, recipient requests
  to 2/minute and total mail submissions to 30/minute. All fail closed. The
  IP limit runs before parsing; recipient/global budgets run after Turnstile.
- Rate counters are approximate and apply per Cloudflare location. These are
  abuse mitigations, not a strict worldwide daily spending ceiling. Review
  provider/Cloudflare usage during rollout; add a durable global budget if
  traffic requires a contractual ceiling.
- Rate keys hash IPs/addresses; logs contain event codes, UUID references and
  provider message IDs only. Bodies, contacts, tokens and provider error
  details are not logged or reflected in errors. Query strings are redacted
  from Worker logs and traces. No report database is created.
- Request and provider response bodies have size and time bounds. Upstream
  requests have deadlines. Missing bindings/configuration block sending.
- Keys belong only in Workers secrets. The Resend key must use
  `sending_access` restricted to the verified `ziontechgroup.com` domain.

## Validate and deploy

Run without installing the main site's dependencies:

```sh
node --test workers/discovery-delivery/*.test.mjs
```

From this directory, run a current Wrangler dry-run/runtime validation before
deployment. The versioned configuration sets the Worker name, custom domain,
compatibility date, three rate-limit namespaces and redacted observability.
Verify the namespace IDs are unused by other services before provisioning.

Required bindings:

| Binding | Kind | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret | Domain-restricted sending key |
| `TURNSTILE_SECRET_KEY` | Secret | Server-side challenge validation |
| `TURNSTILE_SITE_KEY` | Plain variable | Public widget key; never a test key |
| `DELIVERY_MODE` | Plain variable | `internal_qa`, `public`, or any other value to disable sends |
| `IP_LIMITER`, `EMAIL_LIMITER`, `GLOBAL_LIMITER` | Rate limits | Configured limits above |
| `VERSION_METADATA` | Version metadata | Non-secret deployed version in health endpoint |

Provision the widget for `ziontechgroup.com` (including its subdomains), store
the secret directly in Workers, and insert the public site key into the
deployment configuration. Upload only this service's modules. Attach only
`discovery-api.ziontechgroup.com`; keep Workers.dev and preview URLs disabled.
The existing Worker and apex DNS are outside this deployment's scope.

`GET /health` reports configuration and mode without secrets.
`GET /preview/discovery/` exists only in `internal_qa` mode, has `noindex` and
a restrictive CSP, and exercises the same endpoint, challenge and limits.
Its local text download remains available before or after a send failure.

### Release and evidence

1. Review/test the exact source and publish it through the repository's
   integration policy. Record the source commit and Cloudflare version.
2. Deploy in `internal_qa`; confirm health, restrictive CORS, request rejection
   and that the existing website/asset Worker remain untouched.
3. Submit one uniquely identified synthetic QA from the real preview with a
   real Turnstile token, an authorized Zion recipient, and Commercial/SDM CC.
4. Correlate the API reference, provider message ID, provider events and actual
   recipient inbox evidence. Distinguish SMTP delivery from group visibility.
5. Integrate the public site's structured payload and real widget through its
   normal review/gates. Preserve local recommendations and download, uncertain
   states, timeout protection and duplicate prevention.
6. Enable `public` only with that reviewed integration and delivery evidence.
   Roll back sending by setting `DELIVERY_MODE=disabled`; do not remove
   validation or rate limits to force success.

An existing FormSubmit request on December 8, 2026 showed an uncertain/timeout
state in the browser but was received later by a participant. Earlier attempts
also encountered provider errors. That is evidence of inconsistent acceptance
feedback, not proof that every FormSubmit request fails. The replacement keeps
the distinction between uncertain acceptance and delivery, and must not
silently replay requests that could already have reached a recipient.

Primary API references: [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys),
[Resend restricted keys](https://resend.com/docs/api-reference/api-keys/create-api-key),
[Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/),
[Workers rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).


## SDM copy policy candidate — local review only

This proposed envelope change is not deployed. Coordinate public-form recipient
disclosures, repository review, release baseline, and provider quota/cost approval
before public activation. Reply-To remains Commercial. Do not replay pending or
uncertain submissions, create new request IDs to force retries, or change the
idempotency prefix around this release. Inbox delivery and distribution-group
visibility still require separate authorized evidence.
