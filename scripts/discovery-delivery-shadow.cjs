'use strict';

// Offline Discovery delivery policy exercise. Never imports a transport, persists
// data, or sends anything. Only fixture-* identifiers are allowed; provide the
// same synthetic alias for both roles to exercise one mailbox serving two roles.
// Exercise these fixtures with: node --test scripts/test-discovery-delivery-shadow.cjs

const ROLES = ['participant', 'commercial'];
const MAX_ATTEMPTS = 2;
const RETRY_REASON = 'transient-preflight';
const REASONS = new Set([RETRY_REASON, 'permanent-preflight']);
const KINDS = new Set([
  'request-accepted',
  'smtp-accepted',
  'smtp-delayed',
  'smtp-bounced',
  'mailbox-confirmed',
  'confirmed-not-sent',
  'unknown',
]);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

function fixtureId(value, field) {
  if (typeof value !== 'string' || !/^fixture-[a-z0-9][a-z0-9-]{0,39}$/.test(value)) {
    throw new TypeError(field + ' must use a synthetic fixture-* identifier');
  }
  return value;
}

function checkAttempt(value, highest = MAX_ATTEMPTS) {
  if (!Number.isInteger(value) || value < 1 || value > highest) {
    throw new RangeError('Attempt is outside the declared fixture range');
  }
  return value;
}

function mapSubmissions(input) {
  const submissions = new Map();
  for (const { id, recipients, currentAttempts = {} } of input) {
    fixtureId(id, 'Submission ID');
    if (submissions.has(id)) {throw new Error('Duplicate fixture submission');}
    if (!isRecord(recipients) || Object.keys(recipients).length !== ROLES.length ||
      ROLES.some(role => !Object.hasOwn(recipients, role))) {
      throw new TypeError('Supply exactly one synthetic alias for each role');
    }
    if (!isRecord(currentAttempts)) {throw new TypeError('currentAttempts must be an alias map');}
    const targets = new Map();
    for (const role of ROLES) {
      const alias = fixtureId(recipients[role], 'Recipient alias');
      const current = Object.hasOwn(currentAttempts, alias)
        ? checkAttempt(currentAttempts[alias])
        : 1;
      const target = targets.get(alias) ?? {
        roles: [],
        current,
        attempts: Array.from({ length: current }, () => ({
          observations: new Map(),
          retryApproved: false,
        })),
      };
      target.roles.push(role);
      targets.set(alias, target);
    }
    for (const alias of Object.keys(currentAttempts)) {
      if (!targets.has(alias)) {throw new Error('Attempt declaration has no matching recipient');}
    }
    submissions.set(id, { targets, recipients: { ...recipients } });
  }
  return submissions;
}

function locateAttempt(submissions, observation) {
  const { submissionId, recipient, attempt } = observation;
  fixtureId(submissionId, 'Submission ID');
  fixtureId(recipient, 'Recipient alias');
  const target = submissions.get(submissionId)?.targets.get(recipient);
  if (!target) {throw new Error('Observation has no matching fixture recipient');}
  return target.attempts[checkAttempt(attempt, target.current) - 1];
}

function hasSendEvidence(evidence) {
  return evidence.requestAccepted || evidence.smtpAccepted || evidence.smtpDelayed ||
    evidence.smtpBounced || evidence.mailboxConfirmed;
}

function readState(lane) {
  const facts = new Set();
  const reasons = new Set();
  let idConflict = false;
  for (const versions of lane.observations.values()) {
    if (versions.size !== 1) {
      idConflict = true;
      continue;
    }
    const { kind, reason } = versions.values().next().value;
    facts.add(kind);
    if (reason) {reasons.add(reason);}
  }
  const evidence = {
    requestAccepted: facts.has('request-accepted'),
    smtpAccepted: facts.has('smtp-accepted'),
    smtpDelayed: facts.has('smtp-delayed'),
    smtpBounced: facts.has('smtp-bounced'),
    mailboxConfirmed: facts.has('mailbox-confirmed'),
    confirmedNotSent: facts.has('confirmed-not-sent'),
    unknown: facts.has('unknown'),
  };
  const conflict = idConflict || reasons.size > 1 ||
    (evidence.confirmedNotSent && hasSendEvidence(evidence)) ||
    (evidence.mailboxConfirmed && evidence.smtpBounced);
  let status = 'awaiting-evidence';
  if (conflict) {status = 'conflict';}
  else if (evidence.mailboxConfirmed) {status = 'mailbox-confirmed';}
  else if (evidence.smtpBounced) { status = 'smtp-bounced'; }
  else if (evidence.unknown) {status = 'unknown';}
  else if (evidence.smtpAccepted) {status = 'smtp-accepted';}
  else if (evidence.smtpDelayed) { status = 'smtp-delayed'; }
  else if (evidence.confirmedNotSent) {status = 'confirmed-not-sent';}
  else if (evidence.requestAccepted) {status = 'request-accepted';}
  return { status, evidence, confirmedNotSentReasons: [...reasons].sort() };
}

/**
 * Reconcile an unordered batch of synthetic observations and optional approvals.
 *
 * submissions: [{ id, recipients: { participant, commercial }, currentAttempts? }]
 * currentAttempts: map from synthetic alias to declared attempt 1 or 2.
 * observations: [{ id, submissionId, recipient, attempt, kind, reason? }]
 * retryApprovals: [{ submissionId, recipient, attempt, reason: 'transient-preflight' }]
 *
 * "confirmed-not-sent" denotes positive fixture evidence that a send never started,
 * not a timeout, absent callback, rejection after SMTP acceptance, or missing receipt.
 * Approvals apply only to the given recipient attempt and never change its evidence.
 * An SMTP acceptance is not evidence that the user's mailbox received the result.
 * In synthetic fixtures, map email.delivered to smtp-accepted, email.delivery_delayed
 * to smtp-delayed and email.bounced to smtp-bounced. None is preflight proof.
 * Delay does not supersede a later terminal outcome when callbacks arrive out of
 * order. Bounce plus mailbox confirmation on the same lane requires review.
 * Time since a send, including expiry of a provider idempotency key, is never
 * evidence that a send did not happen and cannot authorize replay.
 * The same webhook ID is idempotent within a recipient attempt; conflicting payloads
 * for that ID require review. Old observations stay on their declared attempt.
 * Declared attempts represent external history; this function never creates one.
 */
function reconcileDeliveryShadow({
  submissions: input,
  observations = [],
  retryApprovals = [],
} = {}) {
  if (![input, observations, retryApprovals].every(Array.isArray)) {
    throw new TypeError('Supply submissions, observations and approvals as arrays');
  }
  const submissions = mapSubmissions(input);
  for (const observation of observations) {
    const { id, kind, reason } = observation;
    fixtureId(id, 'Observation ID');
    if (!KINDS.has(kind)) {throw new TypeError('Unknown kind; use unknown for ambiguous evidence');}
    if (kind === 'confirmed-not-sent' ? !REASONS.has(reason) : reason !== undefined) {
      throw new TypeError('Only confirmed-not-sent accepts a recognized preflight reason');
    }
    const lane = locateAttempt(submissions, observation);
    const versions = lane.observations.get(id) ?? new Map();
    versions.set(JSON.stringify([kind, reason ?? null]), { kind, reason });
    lane.observations.set(id, versions);
  }
  for (const approval of retryApprovals) {
    if (approval.reason !== RETRY_REASON) {throw new TypeError('Approval must name the allowed preflight reason');}
    locateAttempt(submissions, approval).retryApproved = true;
  }
  const retryPlan = [];
  const status = [];
  for (const [submissionId, { targets, recipients }] of submissions) {
    const view = new Map();
    for (const [recipient, target] of targets) {
      const attempts = target.attempts.map((lane, i) => ({ attempt: i + 1, ...readState(lane) }));
      const current = attempts[target.current - 1];
      if (current.status === 'confirmed-not-sent' &&
        current.confirmedNotSentReasons[0] === RETRY_REASON &&
        target.attempts[target.current - 1].retryApproved &&
        target.current < MAX_ATTEMPTS) {
        retryPlan.push({
          decision: 'plan-only',
          submissionId,
          recipient,
          roles: [...target.roles],
          fromAttempt: target.current,
          nextAttempt: target.current + 1,
          reason: RETRY_REASON,
        });
      }
      view.set(recipient, { recipient, currentAttempt: target.current, attempts });
    }
    status.push({
      submissionId,
      roles: Object.fromEntries(ROLES.map(role => [role, view.get(recipients[role])])),
    });
  }
  return { status, retryPlan };
}


// Normalize only fabricated transport evidence into the existing offline reducer.
// This is a contract fixture, not a Resend adapter or deployed webhook handler.
const PROVIDER_KINDS = new Map([
  ['email.sent', 'request-accepted'],
  ['email.delivered', 'smtp-accepted'],
  ['email.delivery_delayed', 'smtp-delayed'],
  ['email.bounced', 'smtp-bounced'],
  ['email.failed', 'unknown'],
  ['email.suppressed', 'unknown'],
]);

function correlationKey({ submissionId, recipient, attempt }) {
  return JSON.stringify([submissionId, recipient, attempt]);
}

function fixtureMessageKey({ providerEmailId, rfcMessageId }) {
  return JSON.stringify([
    fixtureId(providerEmailId, 'Provider email ID'),
    fixtureId(rfcMessageId, 'RFC Message-ID alias'),
  ]);
}

function indexFixtureBindings(submissions, bindings) {
  const declared = mapSubmissions(submissions);
  const lanes = new Map();
  const emails = new Map();
  const rfc = new Map();
  for (const binding of bindings) {
    locateAttempt(declared, binding);
    const key = correlationKey(binding);
    const messageKey = fixtureMessageKey(binding);
    const eventScope = JSON.stringify([binding.submissionId, binding.attempt, messageKey]);
    if (lanes.has(key)) {throw new Error('Duplicate fixture lane binding');}
    for (const [index, id] of [[emails, binding.providerEmailId], [rfc, binding.rfcMessageId]]) {
      if (index.has(id) && index.get(id) !== eventScope) {
        throw new Error('Conflicting fixture message binding');
      }
      index.set(id, eventScope);
    }
    lanes.set(key, messageKey);
  }
  return lanes;
}

function normalizeFixtureEvidence(events, lanes, source) {
  const seen = new Map();
  const observations = [];
  for (const event of events) {
    const id = fixtureId(event.id, 'Fixture evidence ID');
    const key = correlationKey(event);
    const messageKey = fixtureMessageKey(event);
    if (lanes.get(key) !== messageKey) {throw new Error('Unbound fixture evidence');}
    if (event.verified !== true) {throw new Error('Unverified fixture evidence');}
    const kind = source === 'mailbox'
      ? (event.kind === 'mailbox-confirmed' ? event.kind : undefined)
      : PROVIDER_KINDS.get(event.kind);
    if (!kind) {throw new Error('Unknown fixture evidence type');}
    const scope = JSON.stringify([key, messageKey, kind]);
    if (seen.has(id)) {
      if (seen.get(id) !== scope) {throw new Error('Conflicting fixture evidence ID');}
      continue;
    }
    seen.set(id, scope);
    observations.push({ id, submissionId: event.submissionId, recipient: event.recipient,
      attempt: event.attempt, kind });
  }
  return observations;
}

/**
 * Bind fabricated recipient attempts to provider/RFC identifiers before reducing.
 * A shared email/RFC pair may serve distinct recipients only within one submission
 * and attempt. Each recipient needs its own event and mailbox receipt.
 * IDs in the two evidence sources must also be distinct. No retry is authorized.
 */
function reconcileCorrelatedDeliveryFixtures({ submissions, bindings, providerEvents = [],
  mailboxReceipts = [] } = {}) {
  if (![submissions, bindings, providerEvents, mailboxReceipts].every(Array.isArray)) {
    throw new TypeError('Supply fixture arrays');
  }
  const lanes = indexFixtureBindings(submissions, bindings);
  const observations = normalizeFixtureEvidence(providerEvents, lanes, 'provider');
  const mailbox = normalizeFixtureEvidence(mailboxReceipts, lanes, 'mailbox');
  const eventIds = new Set(observations.map(item => item.id));
  if (mailbox.some(item => eventIds.has(item.id))) {
    throw new Error('Fixture evidence ID reused by different sources');
  }
  return reconcileDeliveryShadow({ submissions, observations: observations.concat(mailbox) });
}

module.exports = { reconcileDeliveryShadow, reconcileCorrelatedDeliveryFixtures };
