'use strict';

// Run from the repository root: node --test scripts/test-discovery-delivery-shadow.cjs
const assert = require('node:assert/strict');
const test = require('node:test');
const { reconcileDeliveryShadow, reconcileCorrelatedDeliveryFixtures } = require('./discovery-delivery-shadow.cjs');

const ID = 'fixture-submission';
const P = 'fixture-p';
const C = 'fixture-c';

function submission(participant = P, commercial = C, currentAttempts = {}) {
  return { id: ID, recipients: { participant, commercial }, currentAttempts };
}

function observation(id, kind, recipient = P, attempt = 1, reason) {
  return { id: 'fixture-event-' + id, submissionId: ID, recipient, attempt, kind, reason };
}

function approval(recipient = P, attempt = 1, reason = 'transient-preflight') {
  return { submissionId: ID, recipient, attempt, reason };
}

function reconcile(observations = [], retryApprovals = [], sample = submission()) {
  return reconcileDeliveryShadow({ submissions: [sample], observations, retryApprovals });
}

function lane(result, role = 'participant') {
  const recipient = result.status[0].roles[role];
  return recipient.attempts[recipient.currentAttempt - 1];
}

test('no evidence is neither delivery nor proof to retry', () => {
  const result = reconcile([], [approval()]);
  assert.equal(lane(result).status, 'awaiting-evidence');
  assert.equal(lane(result, 'commercial').status, 'awaiting-evidence');
  assert.deepEqual(result.retryPlan, []);
});

test('request and SMTP acceptance never stand in for mailbox confirmation', () => {
  const request = observation('request', 'request-accepted');
  const smtp = observation('smtp', 'smtp-accepted');
  const result = reconcile([request, smtp], [approval()]);
  assert.equal(lane(reconcile([request])).status, 'request-accepted');
  assert.equal(lane(result).status, 'smtp-accepted');
  assert.deepEqual(lane(result).evidence, {
    requestAccepted: true,
    smtpAccepted: true,
    smtpDelayed: false,
    smtpBounced: false,
    mailboxConfirmed: false,
    confirmedNotSent: false,
    unknown: false,
  });
  assert.deepEqual(result.retryPlan, []);
});

test('out-of-order delivery and exact duplicate IDs are idempotent', () => {
  const request = observation('request', 'request-accepted');
  const smtp = observation('smtp', 'smtp-accepted');
  const mailbox = observation('mailbox', 'mailbox-confirmed');
  const result = reconcile([mailbox, smtp, mailbox, request, smtp]);
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.deepEqual(result, reconcile([request, smtp, mailbox]));
  assert.equal(lane(reconcile([mailbox])).evidence.smtpAccepted, false);
});

test('one delivered recipient and one verified preflight failure are independent', () => {
  const delivered = observation('delivered', 'mailbox-confirmed');
  const notSent = observation('preflight', 'confirmed-not-sent', C, 1, 'transient-preflight');
  const result = reconcile([delivered, notSent], [approval(), approval(C), approval(C)]);
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.equal(lane(result, 'commercial').status, 'confirmed-not-sent');
  assert.deepEqual(result.retryPlan, [{
    decision: 'plan-only',
    submissionId: ID,
    recipient: C,
    roles: ['commercial'],
    fromAttempt: 1,
    nextAttempt: 2,
    reason: 'transient-preflight',
  }]);
});

test('identical recipient aliases share a lane and one plan', () => {
  const shared = submission(P, P);
  const notSent = observation('preflight', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const result = reconcile([notSent, notSent], [approval(), approval()], shared);
  assert.deepEqual(result.status[0].roles.participant, result.status[0].roles.commercial);
  assert.equal(result.retryPlan.length, 1);
  assert.deepEqual(result.retryPlan[0].roles, ['participant', 'commercial']);
  const delivered = reconcile([observation('delivery', 'mailbox-confirmed')], [], shared);
  assert.equal(lane(delivered, 'participant').status, 'mailbox-confirmed');
  assert.equal(lane(delivered, 'commercial').status, 'mailbox-confirmed');
});

test('unknown blocks a retry even with a positive preflight record and approval', () => {
  const timeout = observation('timeout', 'unknown');
  const notSent = observation('preflight', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const result = reconcile([timeout, notSent], [approval()]);
  assert.equal(lane(result).status, 'unknown');
  assert.deepEqual(result.retryPlan, []);
  assert.deepEqual(result, reconcile([notSent, timeout], [approval()]));
});

test('later mailbox confirmation cannot be replaced by a stale unknown', () => {
  const delivered = observation('delivered', 'mailbox-confirmed');
  const timeout = observation('timeout', 'unknown');
  const result = reconcile([delivered, timeout], [approval()]);
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.equal(lane(result).evidence.unknown, true);
  assert.deepEqual(result.retryPlan, []);
});

test('conflicting payloads under one occurrence ID require review', () => {
  const notSent = observation('same', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const smtp = observation('same', 'smtp-accepted');
  const result = reconcile([notSent, smtp], [approval()]);
  assert.equal(lane(result).status, 'conflict');
  assert.deepEqual(result.retryPlan, []);
  assert.deepEqual(result, reconcile([smtp, notSent, smtp], [approval()]));
});

test('distinct contradictory SMTP and not-sent records require review', () => {
  const notSent = observation('preflight', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const smtp = observation('accepted', 'smtp-accepted');
  const result = reconcile([notSent, smtp], [approval()]);
  assert.equal(lane(result).status, 'conflict');
  assert.deepEqual(result.retryPlan, []);
});

test('preflight reasons must be compatible; permanent failures never get a retry plan', () => {
  const permanent = observation('permanent', 'confirmed-not-sent', P, 1, 'permanent-preflight');
  const transient = observation('transient', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const result = reconcile([permanent, transient], [approval()]);
  assert.equal(lane(result).status, 'conflict');
  assert.deepEqual(result.retryPlan, []);
  assert.equal(lane(reconcile([permanent], [approval()])).status, 'confirmed-not-sent');
  assert.deepEqual(reconcile([permanent], [approval()]).retryPlan, []);
});

test('preflight confirmation without exact recipient approval never plans a retry', () => {
  const notSent = observation('preflight', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const result = reconcile([notSent], [approval(C)]);
  assert.equal(lane(result).status, 'confirmed-not-sent');
  assert.deepEqual(result.retryPlan, []);
});

test('old attempt receipts and duplicate conflicts remain historical', () => {
  const sample = submission(P, C, { [P]: 2 });
  const old = observation('receipt', 'mailbox-confirmed');
  const oldConflict = observation('receipt', 'unknown');
  const current = observation('receipt', 'smtp-accepted', P, 2);
  const result = reconcile([current, old, oldConflict], [approval()], sample);
  assert.equal(lane(result).status, 'smtp-accepted');
  assert.equal(result.status[0].roles.participant.attempts[0].status, 'conflict');
  assert.deepEqual(result.retryPlan, []);
});

test('attempt two is terminal for retry planning even if preflight failed', () => {
  const sample = submission(P, C, { [P]: 2 });
  const notSent = observation('preflight', 'confirmed-not-sent', P, 2, 'transient-preflight');
  const result = reconcile([notSent], [approval(P, 2)], sample);
  assert.equal(lane(result).status, 'confirmed-not-sent');
  assert.deepEqual(result.retryPlan, []);
});

test('undeclared future attempts and out-of-bound attempt histories are rejected', () => {
  assert.throws(() => reconcile([observation('future', 'smtp-accepted', P, 2)]), RangeError);
  assert.throws(() => reconcile([], [], submission(P, C, { [P]: 3 })), RangeError);
});

test('fixture IDs and exact submission/recipient bindings are mandatory', () => {
  assert.throws(() => reconcile([], [], submission('not-fixture', C)), TypeError);
  assert.throws(() => reconcile([observation('other', 'mailbox-confirmed', 'fixture-third')]),
    /no matching fixture recipient/);
  assert.throws(() => reconcile([observation('wrong-reason', 'confirmed-not-sent', P, 1)]),
    TypeError);
  assert.throws(() => reconcileDeliveryShadow({ submissions: [submission(), submission()] }),
    /Duplicate fixture submission/);
  assert.throws(() => reconcile([], [approval(P, 1, 'permanent-preflight')]), TypeError);
});

test('approval does not leak across submissions that share synthetic aliases', () => {
  const other = { ...submission(), id: 'fixture-other-submission' };
  const notSent = observation('preflight', 'confirmed-not-sent', P, 1, 'transient-preflight');
  const second = { ...notSent, submissionId: other.id };
  const result = reconcileDeliveryShadow({
    submissions: [submission(), other],
    observations: [second, notSent],
    retryApprovals: [approval()],
  });
  assert.equal(result.retryPlan.length, 1);
  assert.equal(result.retryPlan[0].submissionId, ID);
  assert.equal(result.status[1].roles.participant.attempts[0].status, 'confirmed-not-sent');
});

test('one provider-accepted request can produce both SMTP acceptance and a bounce', () => {
  const request = 'provider-request';
  const participantAccepted = observation(request, 'request-accepted');
  const commercialAccepted = observation(request, 'request-accepted', C);
  const delivered = observation('smtp-delivered', 'smtp-accepted');
  const delayed = observation('smtp-delay', 'smtp-delayed', C);
  const bounced = observation('smtp-bounce', 'smtp-bounced', C);
  const approvals = [approval(), approval(C)];
  const expected = reconcile([participantAccepted, commercialAccepted, delayed, delivered, bounced], approvals);
  const reordered = reconcile([bounced, delivered, bounced, commercialAccepted,
    delayed, participantAccepted, delayed], approvals);
  assert.deepEqual(reordered, expected);
  assert.equal(lane(expected).status, 'smtp-accepted');
  assert.equal(lane(expected).evidence.mailboxConfirmed, false);
  assert.equal(lane(expected, 'commercial').status, 'smtp-bounced');
  assert.equal(lane(expected, 'commercial').evidence.requestAccepted, true);
  assert.equal(lane(expected, 'commercial').evidence.smtpDelayed, true);
  assert.deepEqual(expected.retryPlan, []);
});

test('a stale delay does not downgrade a terminal delivery or prove a preflight failure', () => {
  const delay = observation('delay', 'smtp-delayed', C);
  const smtp = observation('smtp', 'smtp-accepted', C);
  const mailbox = observation('inbox', 'mailbox-confirmed', C);
  assert.equal(lane(reconcile([delay], [approval(C)]), 'commercial').status, 'smtp-delayed');
  assert.deepEqual(reconcile([delay], [approval(C)]).retryPlan, []);
  assert.equal(lane(reconcile([smtp, delay]), 'commercial').status, 'smtp-accepted');
  assert.equal(lane(reconcile([mailbox, delay]), 'commercial').status, 'mailbox-confirmed');
  const notSent = observation('preflight', 'confirmed-not-sent', C, 1, 'transient-preflight');
  const conflict = reconcile([delay, notSent], [approval(C)]);
  assert.equal(lane(conflict, 'commercial').status, 'conflict');
  assert.deepEqual(conflict.retryPlan, []);
});

test('a bounce conflicts with mailbox proof and never qualifies as not-sent', () => {
  const bounce = observation('bounce', 'smtp-bounced', C);
  for (const other of [
    observation('inbox', 'mailbox-confirmed', C),
    observation('preflight', 'confirmed-not-sent', C, 1, 'transient-preflight'),
  ]) {
    const result = reconcile([bounce, other, bounce], [approval(C)]);
    assert.equal(lane(result, 'commercial').status, 'conflict');
    assert.deepEqual(result.retryPlan, []);
  }
});

test('an unresolved participant timeout cannot be replayed after the synthetic day boundary', () => {
  const timeout = observation('timeout', 'unknown');
  const inbox = observation('commercial-inbox', 'mailbox-confirmed', C);
  const approvals = [approval(), approval(C)];
  const initial = reconcile([timeout], approvals);
  assert.deepEqual(initial.retryPlan, []);

  // A delayed independent inbox observation at the next-day review does not
  // change the unresolved participant lane or authorize another attempt.
  const nextDayReview = reconcile([inbox, timeout, timeout], approvals);
  assert.equal(lane(nextDayReview, 'commercial').status, 'mailbox-confirmed');
  assert.deepEqual(lane(nextDayReview), lane(initial));
  assert.deepEqual(nextDayReview.retryPlan, []);
});

test('provider acceptance conflicts with claimed preflight not-sent in the same lane', () => {
  const accepted = observation('request', 'request-accepted', C);
  const notSent = observation('preflight', 'confirmed-not-sent', C, 1, 'transient-preflight');
  for (const events of [[accepted, notSent], [notSent, accepted, accepted]]) {
    const result = reconcile(events, [approval(C)]);
    assert.equal(lane(result, 'commercial').status, 'conflict');
    assert.deepEqual(result.retryPlan, []);
  }
});

test('shared request receipt plus participant mailbox evidence does not establish Commercial delivery', () => {
  const participantRequest = observation('shared-request', 'request-accepted', P);
  const commercialRequest = observation('shared-request', 'request-accepted', C);
  const participantServer = observation('participant-server', 'smtp-accepted', P);
  const participantInbox = observation('participant-inbox', 'mailbox-confirmed', P);
  const commercialBounce = observation('commercial-bounce', 'smtp-bounced', C);
  const events = [participantRequest, commercialRequest, participantServer, participantInbox, commercialBounce];
  const result = reconcile(events, [approval(P), approval(C)]);
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.equal(lane(result, 'commercial').status, 'smtp-bounced');
  assert.equal(lane(result, 'commercial').evidence.mailboxConfirmed, false);
  assert.deepEqual(result.retryPlan, []);
  assert.deepEqual(reconcile([...events].reverse().concat(commercialBounce), [approval(P), approval(C)]), result);
});

test('a historical Commercial mailbox receipt cannot prove delivery for the current attempt', () => {
  const sample = submission(P, C, { [C]: 2 });
  const historical = observation('commercial-inbox', 'mailbox-confirmed', C, 1);
  const current = observation('commercial-server', 'smtp-accepted', C, 2);
  const result = reconcile([current, historical, historical], [approval(C, 2)], sample);
  assert.equal(lane(result, 'commercial').status, 'smtp-accepted');
  assert.equal(lane(result, 'commercial').evidence.mailboxConfirmed, false);
  assert.equal(result.status[0].roles.commercial.attempts[0].status, 'mailbox-confirmed');
  assert.deepEqual(result.retryPlan, []);
});

function binding(recipient = P, attempt = 1, suffix = 'one') {
  return { submissionId: ID, recipient, attempt, providerEmailId: 'fixture-email-' + suffix,
    rfcMessageId: 'fixture-rfc-' + suffix };
}

function evidence(id, kind, laneBinding, verified = true) {
  return { ...laneBinding, id: 'fixture-correlated-' + id, kind, verified };
}

function correlated(providerEvents = [], mailboxReceipts = [], bindings = [binding(P), binding(C)],
  sample = submission()) {
  return reconcileCorrelatedDeliveryFixtures({ submissions: [sample], bindings, providerEvents,
    mailboxReceipts });
}

test('shared provider message has separate recipient outcomes, not mailbox proof', () => {
  const p = binding(P);
  const c = binding(C);
  const result = correlated([evidence('p', 'email.delivered', p), evidence('c', 'email.bounced', c)]);
  assert.equal(lane(result).status, 'smtp-accepted');
  assert.equal(lane(result, 'commercial').status, 'smtp-bounced');
  assert.equal(lane(result).evidence.mailboxConfirmed, false);
  assert.deepEqual(result.retryPlan, []);
});

test('independent mailbox receipt proves only its exact recipient', () => {
  const p = binding(P);
  const c = binding(C);
  const events = [evidence('p', 'email.delivered', p), evidence('c', 'email.delivered', c)];
  const inbox = evidence('p-inbox', 'mailbox-confirmed', p);
  const result = correlated(events, [inbox]);
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.equal(lane(result, 'commercial').status, 'smtp-accepted');
  assert.deepEqual(correlated(events.reverse(), [inbox, inbox]), result);
});

test('provider event cannot claim mailbox confirmation or be reused across recipient lanes', () => {
  const p = binding(P);
  const c = binding(C);
  assert.throws(() => correlated([evidence('x', 'mailbox-confirmed', p)]), /type/);
  assert.throws(() => correlated([evidence('x', 'email.delivered', p),
    evidence('x', 'email.delivered', c)]), /evidence ID/);
});

test('mismatched message, RFC, request, attempt and recipient evidence is rejected', () => {
  const p = binding(P);
  const event = evidence('p', 'email.delivered', p);
  for (const fields of [{ providerEmailId: 'fixture-email-other' }, { rfcMessageId: 'fixture-rfc-other' },
    { submissionId: 'fixture-other' }, { attempt: 2 }, { recipient: 'fixture-other' }]) {
    assert.throws(() => correlated([{ ...event, ...fields }]), /Unbound/);
  }
  assert.throws(() => correlated([evidence('noverify', 'email.delivered', p, false)]), /Unverified/);
});

test('historical mailbox receipt remains historical with a different current provider ID', () => {
  const p = binding(P);
  const old = binding(C, 1, 'old');
  const current = binding(C, 2, 'new');
  const sample = submission(P, C, { [C]: 2 });
  const result = correlated([evidence('current', 'email.sent', current)],
    [evidence('old', 'mailbox-confirmed', old)], [p, old, current], sample);
  assert.equal(lane(result, 'commercial').status, 'request-accepted');
  assert.equal(result.status[0].roles.commercial.attempts[0].status, 'mailbox-confirmed');
  assert.deepEqual(result.retryPlan, []);
});

test('delivery delay and failure remain non-mailbox evidence and never imply retry', () => {
  const p = binding(P);
  const c = binding(C);
  const events = [evidence('delay', 'email.delivery_delayed', p),
    evidence('delivered', 'email.delivered', p), evidence('unknown', 'email.failed', c)];
  const result = correlated(events);
  assert.equal(lane(result).status, 'smtp-accepted');
  assert.equal(lane(result, 'commercial').status, 'unknown');
  assert.deepEqual(correlated(events.reverse()), result);
  assert.deepEqual(result.retryPlan, []);
});

test('conflicting bindings and evidence reused between sources fail closed', () => {
  const p = binding(P);
  const c = binding(C);
  assert.throws(() => correlated([], [], [p, p]), /Duplicate/);
  assert.throws(() => correlated([], [], [p, { ...c, rfcMessageId: 'fixture-rfc-other' }]), /Conflicting/);
  assert.throws(() => correlated([evidence('same', 'email.delivered', p)],
    [evidence('same', 'mailbox-confirmed', p)]), /different sources/);
});

test('same synthetic mailbox for both roles is explicit and one receipt serves that alias', () => {
  const p = binding(P);
  const result = correlated([evidence('p', 'email.delivered', p)],
    [evidence('inbox', 'mailbox-confirmed', p)], [p], submission(P, P));
  assert.equal(lane(result).status, 'mailbox-confirmed');
  assert.equal(lane(result, 'commercial').status, 'mailbox-confirmed');
});
