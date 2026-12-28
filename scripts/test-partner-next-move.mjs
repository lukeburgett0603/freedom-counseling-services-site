// Referral partners: suggested message and reminder. npm run test:partners
import assert from 'node:assert/strict';
import { nextReminder, suggestMessage } from '../src/lib/partnerNextMove.ts';
import { buildOutreachMessage } from '../src/lib/outreachKit.ts';

const msg = (o) => suggestMessage({ status: 'active', stoppedReferring: false, hasReferred: true, hasReplied: false, thankedDaysAgo: null, ...o });
assert.equal(msg({}), 'thank_you_note');
assert.equal(msg({ hasReferred: false }), 'check_in', 'never thank someone who has sent no one');
assert.equal(msg({ stoppedReferring: true }), 'check_in');
assert.equal(msg({ thankedDaysAgo: 30 }), 'check_in', 'not the same thank-you every month');
assert.equal(msg({ thankedDaysAgo: 90 }), 'thank_you_note');
assert.equal(msg({ status: 'prospect' }), 'intro_email');
assert.equal(msg({ status: 'contacted' }), 'follow_up_email');
assert.equal(msg({ status: 'contacted', hasReplied: true }), 'blank');
assert.equal(msg({ status: 'meeting' }), 'drop_off_note');
assert.equal(msg({ status: 'meeting', hasMet: true }), 'check_in');
assert.equal(msg({ status: 'inactive' }), 'check_in');

const r = (o) => nextReminder({ status: 'active', archived: false, rhythm: 30, hasReplied: false, current: null, contactedOn: '2026-12-28', today: '2026-12-28', ...o });
assert.equal(r({}), '2027-01-27');
assert.equal(r({ rhythm: 90 }), '2027-03-28');
assert.equal(r({ status: 'contacted' }), '2027-01-11', 'two weeks for a first reply');
assert.equal(r({ status: 'contacted', hasReplied: true, rhythm: 60 }), '2027-02-26');
assert.equal(r({ status: 'contacted', hasReplied: true, justReplied: true, rhythm: 60 }), '2027-01-04');
assert.equal(r({ current: '2026-12-01' }), '2027-01-27', 'an overdue date is cleared');
assert.equal(r({ current: '2027-01-02' }), '2027-01-27');
assert.equal(r({ current: '2027-03-01' }), null, 'a later date stays');
assert.equal(r({ status: 'meeting', current: '2026-12-30' }), null, 'the meeting day stays');
assert.equal(r({ status: 'meeting', current: '2026-12-28' }), '2027-01-27');
assert.equal(r({ status: 'meeting', current: '2026-12-30', justMet: true }), '2027-01-27', 'once they have met, on to the next');
assert.equal(r({ contactedOn: '2026-10-01' }), '2026-12-28', 'never in the past');
assert.equal(r({ status: 'inactive' }), null);
assert.equal(r({ archived: true }), null);

const m = buildOutreachMessage('check_in', { partnerName: 'Riverside Pediatrics', partnerCategory: 'pediatrician', contactName: 'Dr. Elena Ruiz', practiceName: 'Sample Counseling Group', phone: '(555) 010-0100', website: 'example.com', city: null, responseNote: null, counselors: [], offersFaithIntegration: false, signer: 'Dana Ellis' });
assert.equal(m.subject, 'Checking in from Sample Counseling Group');
assert.ok(m.body.startsWith("Hello Dr. Ruiz,\n\nI wanted to check in and see how things are going at Riverside Pediatrics. We're still here for the families you care for whenever counseling would help."));
assert.ok(!/[—–\[]/.test(m.body + m.subject));
console.log('Partner next move: all checks passed.');
