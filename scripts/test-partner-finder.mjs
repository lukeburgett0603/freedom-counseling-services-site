// Partner finder and the other-therapists email (half-done steps, piece 1).
// npm run test:finder
import assert from 'node:assert/strict';
import { finderCards, parsePlace } from '../src/lib/partnerFinder.ts';
import { buildOutreachMessage } from '../src/lib/outreachKit.ts';

const keys = (r) => ({ best: r.best.map((c) => c.key), more: r.more.map((c) => c.key) });
const ky = [{ city: 'Louisville', state: 'KY' }];

// Couples + anxiety, no faith: the approved table, then therapists; no Christian schools anywhere.
let r = keys(finderCards({ services: ['Couples Counseling', 'Anxiety Counseling'], offersFaith: false, places: ky }));
assert.deepEqual(r.best, ['attorney', 'pastor', 'marriage_mentor', 'family_doctor', 'psychiatrist', 'therapist']);
assert.ok(!r.more.includes('christian_school') && !r.best.includes('christian_school'));

// Christian practice (setting or service): Christian schools shown among the best fits.
r = keys(finderCards({ services: ['Grief Counseling'], offersFaith: true, places: ky }));
assert.deepEqual(r.best, ['funeral', 'pastor', 'christian_school', 'therapist']);
r = keys(finderCards({ services: ['Christian Counseling'], offersFaith: false, places: ky }));
assert.ok(r.best.includes('christian_school'));

// Children and teens; perinatal; work stress; nothing matched still shows therapists.
assert.deepEqual(keys(finderCards({ services: ['Child & Teen Counseling'], offersFaith: false, places: ky })).best, ['pediatrician', 'school_counselor', 'family_doctor', 'therapist']);
assert.ok(keys(finderCards({ services: ['Postpartum support'], offersFaith: false, places: ky })).best.includes('obgyn'));
assert.ok(keys(finderCards({ services: ['Executive burnout'], offersFaith: false, places: ky })).best.includes('employer'));
assert.deepEqual(keys(finderCards({ services: [], offersFaith: false, places: ky })).best, ['therapist']);

// Searches are filled per place, with links that never carry anything but the search.
const two = finderCards({ services: [], offersFaith: false, places: [...ky, { city: 'Elizabethtown', state: 'KY' }] });
const t = two.best[0];
assert.equal(t.filled.length, 4);
assert.ok(t.filled.some((s) => s.q === 'counselor near Elizabethtown, KY'));
assert.ok(t.filled.every((s) => s.url.startsWith('https://www.google.com/')));

// Places: "City, ST", a bare city takes the home state, online/regions without a city are skipped.
assert.deepEqual(parsePlace('Elizabethtown, KY', 'KY'), { city: 'Elizabethtown', state: 'KY' });
assert.deepEqual(parsePlace('Lexington', 'KY'), { city: 'Lexington', state: 'KY' });
assert.equal(parsePlace('Online', 'KY'), null);
assert.equal(parsePlace('Southern Indiana', 'KY'), null);

// Freedom's real services (Service Hub titles) and faith setting.
const fr = keys(finderCards({ services: ['Couples & Marriage Counseling', 'Grief Counseling', 'Child & Teen Counseling', 'EMDR Therapy', 'Christian / Faith-Based Counseling', 'Porn Addiction Counseling', 'OCD Treatment'], offersFaith: true, places: ky }));
assert.deepEqual(fr.best.slice(0, 3), ['attorney', 'pastor', 'marriage_mentor']);
assert.ok(fr.best.includes('christian_school') && fr.best.includes('funeral') && fr.best.includes('recovery'));
assert.equal(parsePlace('', 'KY'), null);

// The other-therapists email: the approved wording, full counselors left out.
const base = {
  partnerName: 'Oak Counseling', contactName: 'Dr. Jane Smith', practiceName: 'Sample Counseling', phone: '(555) 010-0100',
  website: 'example.com', city: 'Louisville', responseNote: null, offersFaithIntegration: false, signer: 'Luke Burgett',
  counselors: [
    { name: 'A', specialties: ['Anxiety', 'Couples Counseling'], accepting: true, telehealth: true, availability: 'accepting' },
    { name: 'B', specialties: ['Anxiety', 'Grief'], accepting: true, telehealth: true, availability: 'almost_full' },
    { name: 'C', specialties: ['Eating Disorders'], accepting: false, telehealth: true, availability: 'not_accepting' },
  ],
};
const m = buildOutreachMessage('intro_email', { ...base, partnerCategory: 'mental_health' });
assert.equal(m.subject, 'Quick introduction');
assert.ok(m.body.startsWith('Hi Dr. Smith,'));
assert.ok(m.body.includes("I'm Luke Burgett at Sample Counseling in Louisville."));
assert.ok(m.body.includes('We see anxiety, couples counseling, and grief.'));
assert.ok(!m.body.includes('eating'));
assert.ok(m.body.includes('so I can send people your way too'));
assert.ok(m.body.includes('15-minute call or coffee'));
assert.ok(!/https?:|example\.com|—/.test(m.body));
// Every other type keeps the existing introduction.
assert.ok(!buildOutreachMessage('intro_email', { ...base, partnerCategory: 'physician' }).body.includes('send people your way too'));

console.log('Partner finder: all checks passed.');
