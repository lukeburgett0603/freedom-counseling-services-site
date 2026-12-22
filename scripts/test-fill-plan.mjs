// Checks the Fill Plan's math and wording, and how it changes the next step.
// Run: npm run test:fill
import assert from 'node:assert/strict';
const { buildFillPlan, caseloadBand, caseloadTotals, totalsBand, planSentence, paceSentence, stretchSentence, monthLine } = await import('../supabase/functions/_shared/fillPlan.ts');
const { buildStepFacts, libraryCandidates, planEntries, rankSteps, stepReason, foundationProgress } = await import('../supabase/functions/_shared/marketingSteps.ts');

const base = { current: 28, full: 40, goalMonths: 3, finishAnswer: 2, finishes: { recorded: 0, trackedDays: 0 }, bookingGuess: null, requests: 12, newClients: 9, historyDays: 200 };
const plan = (o = {}) => {
  const i = { ...base, counselors: 1, ...o };
  return buildFillPlan({ open: Math.max(0, i.full - i.current), ...i });
};
const say = (p, who = 'owner') => { const s = planSentence(p, who); return `${s.lead} ${s.aim}`.trim(); };

// The example Luke approved.
let p = plan();
assert.deepEqual([p.open, p.toFill, p.finishing, p.newClientsPerMonth, p.inquiriesPerMonth, p.nowPerMonth], [12, 4, 2, 6, 8, 4]);
assert.deepEqual(p.pace, { kind: 'filling', months: 12 });
assert.equal(say(p), 'You have 12 open spots. To fill them in 3 months, aim for 8 inquiries a month');
assert.equal(say(p, 'counselor'), 'You have 12 open spots. To fill them in 3 months, aim for 6 new clients a month');
assert.equal(paceSentence(p), 'At your recent pace, filling these spots would take about 12 months.');
assert.match(stretchSentence(p), /^3 months means about twice the inquiries/);
assert.equal(stretchSentence(plan({ goalMonths: 12 })), '');
assert.equal(monthLine(p, 3, 'owner'), "Aim for 8 inquiries a month. You've had 3 so far this month.");

// Always rounded up, never by a floating-point hair.
assert.equal(plan({ current: 30, goalMonths: 6, finishAnswer: 0, requests: 10, newClients: 10 }).inquiriesPerMonth, 2); // 1.67
assert.equal(plan({ current: 39, goalMonths: 12, finishAnswer: 0 }).inquiriesPerMonth, 1);
assert.equal(plan({ full: 10, current: 7, goalMonths: 3, finishAnswer: 0, requests: 10, newClients: 1 }).inquiriesPerMonth, 10);

// Few inquiries: the guess, labeled. None booked: the guess, never a divide by zero.
p = plan({ requests: 9, newClients: 9 });
assert.deepEqual([p.bookingSource, p.bookingRate, p.inquiriesPerMonth], ['guess', 0.5, 12]);
assert.equal(plan({ requests: 9, newClients: 9, bookingGuess: 75 }).inquiriesPerMonth, 8);
assert.deepEqual([plan({ newClients: 0 }).bookingSource, plan({ newClients: 0 }).inquiriesPerMonth], ['none-booked', 12]);
assert.equal(plan({ newClients: 20 }).bookingRate, 1); // clients from older inquiries

// Finishes: the answer until three months of use, then the records.
assert.equal(plan({ finishes: { recorded: 9, trackedDays: 60 } }).finishingSource, 'answer');
assert.deepEqual([plan({ finishes: { recorded: 9, trackedDays: 90 } }).finishing, plan({ finishes: { recorded: 9, trackedDays: 90 } }).finishingSource], [3, 'recorded']);
assert.equal(plan({ finishes: { recorded: 1, trackedDays: 200 } }).finishingSource, 'answer'); // a forgotten button
p = plan({ finishAnswer: null });
// Not answered: 2 per counselor, labeled as a guess. An answer of 0 is an answer.
assert.deepEqual([p.finishingSource, p.finishing, p.newClientsPerMonth], ['guess', 2, 6]);
assert.equal(plan({ finishAnswer: null, counselors: 5 }).finishing, 10);
assert.deepEqual([plan({ finishAnswer: 0 }).finishingSource, plan({ finishAnswer: 0 }).finishing], ['answer', 0]);
assert.match(paceSentence(p), /^At your recent pace.*our starting guess for clients who finish\.$/);
assert.match(paceSentence(plan({ finishAnswer: null, counselors: 5 })), /^If about 10 clients finish a month, that's more than/);

// Full and over full: aim to stay there.
for (const current of [40, 44]) {
  p = plan({ current });
  assert.deepEqual([p.band, p.open, p.newClientsPerMonth, p.inquiriesPerMonth], ['full', 0, 2, 3]);
  assert.equal(say(p), "You're full. To stay full, aim for 3 inquiries a month");
  assert.equal(stretchSentence(p), '');
}
p = plan({ current: 40, finishAnswer: 0 });
assert.equal(say(p), "You're full.");
assert.equal(monthLine(p, 3, 'owner'), '');

// Pace: new, steady, shrinking, slow, and already on track.
assert.equal(plan({ historyDays: 12, requests: 2, newClients: 1 }).nowPerMonth, null);
assert.equal(plan({ historyDays: 45, requests: 6, newClients: 4 }).nowPerMonth, 4);
assert.equal(plan({ finishAnswer: 3 }).pace.kind, 'steady');
assert.equal(plan({ finishAnswer: 5 }).pace.kind, 'shrinking');
assert.match(paceSentence(plan({ current: 5, finishAnswer: 2 })), /more than two years/);
assert.match(paceSentence(plan({ current: 39 })), /about 1 month\. That's inside your goal/);
assert.equal(plan({ full: 0, current: 0 }), null);
assert.ok(!/will|guarantee|—/.test([p, plan()].map((x) => say(x) + paceSentence(x) + stretchSentence(x)).join(' ').replace('spots will open', '')));

// Bands and totals: only counselors with both numbers, only those in scope.
assert.deepEqual([0, 59, 60, 89, 90, 99, 100, 130].map((n) => caseloadBand(n, 100)), ['open', 'open', 'filling', 'filling', 'near', 'near', 'full', 'full']);
const row = (id, weekly, current, full = null) => ({ counselor_page_id: id, weekly_client_target: weekly, current_active_clients: current, full_caseload: full });
assert.deepEqual(caseloadTotals([row('a', 20, 10), row('b', 20, 30, 34), row('c', null, 5), row('d', 20, null), row('gone', 20, 9)], ['a', 'b', 'c', 'd']), { current: 40, full: 74, open: 34, over: 0, counselors: 4 });
// Someone over full never hides another counselor's openings (found on a real practice, 2026-12-17).
const busy = caseloadTotals([row('k', 20, 15), row('l', 18, 31), row('s', 16, 54)], ['k', 'l', 's', 't', 'r']);
assert.deepEqual(busy, { current: 100, full: 108, open: 30, over: 22, counselors: 5 });
assert.equal(busy.full - busy.current, busy.open - busy.over);
assert.equal(totalsBand(busy), 'filling'); // not "almost full"
p = buildFillPlan({ ...base, ...busy, goalMonths: 6, finishAnswer: null, requests: 100, newClients: 70 });
assert.deepEqual([p.open, p.finishing, p.newClientsPerMonth, p.inquiriesPerMonth], [30, 10, 15, 22]);
assert.equal(totalsBand(caseloadTotals([row('k', 20, 41), row('s', 16, 54)], ['k', 's'])), 'full');

// ---- the step library ----
const counselor = (id, availability_status = 'accepting') => ({ id, title: `${id} Lee, LPCC`, images: { headshot: { url: 'x' } }, session_rate_usd: 100, availability_status });
const facts = (o = {}) => buildStepFacts({
  isCounselor: false, counselors: [counselor('Ana')], caseloads: [row('Ana', 20, 10)], partnerCount: 0,
  business: { lead_auto_reply_enabled: true, google_maps_url: 'x' }, lastReviewLog: null, articles: [{ id: 'a', title: 'Grief', status: 'idea', due_date: null, priority: null, created_at: '2026-01-01' }],
  links: [], kwNames: new Map(), rankRows: [], inquiryCounts: { openWithoutNextStep: 0, clientsMissingSource: 0 }, today: '2026-12-17', ...o,
});
const order = (f, status = new Map()) => rankSteps(libraryCandidates(f), status, f.today, f.band).map((c) => c.key);
const basicsDone = new Map(['gbp-main-category', 'gbp-more-categories', 'gbp-basics', 'gbp-photos', 'listings', 'find-us-link', 'pt-profile@Ana'].map((k) => [k, { step_key: k, status: 'done', done_at: '2026-11-03T12:00:00Z', snoozed_until: null, counselor_page_id: null }]));

// Partners come third: after the automatic reply and the caseload.
let f = facts({ business: { lead_auto_reply_enabled: false, google_maps_url: 'x' }, caseloads: [] });
assert.deepEqual(order(f).slice(0, 4), ['auto-reply', 'caseload@Ana', 'first-partners', 'gbp-main-category']);
assert.equal(f.band, null);
// Three partners clear it, so nothing behind it is blocked; growing to 10 is a later step.
f = facts({ partnerCount: 3 });
assert.equal(order(f)[0], 'gbp-main-category');
assert.ok(order(f).includes('grow-partners'));
assert.ok(!order(facts({ partnerCount: 10 })).some((k) => k.includes('partners')));
assert.equal(order(facts({ partnerCount: 2 })).filter((k) => k.includes('partners')).length, 1);

// Open spots change the order of growth steps.
const growth = (current, extra = {}) => order(facts({ partnerCount: 4, caseloads: [row('Ana', 20, current)], ...extra }), basicsDone);
assert.equal(growth(10)[0], 'grow-partners');
const pos = (list, k) => list.indexOf(k);
assert.ok(pos(growth(10), 'grow-partners') < pos(growth(10), 'gbp-post'));
assert.ok(pos(growth(37), 'gbp-post') < pos(growth(37), 'grow-partners'));
// Full: protect it. These show only then.
const atFull = growth(40);
assert.deepEqual(atFull.slice(0, 2).sort(), ['full-availability@Ana', 'full-refer-out']);
assert.ok(!growth(39).some((k) => k.startsWith('full-')));
assert.ok(!growth(40, { counselors: [counselor('Ana', 'not_accepting')] }).includes('full-availability@Ana'));
// The plan page and progress count follow the same rules.
assert.ok(!planEntries(facts(), new Map(), '2026-12-17').some((e) => e.key === 'full-refer-out'));
assert.ok(planEntries(facts({ caseloads: [row('Ana', 20, 40)] }), new Map(), '2026-12-17').some((e) => e.key === 'full-refer-out'));
assert.equal(foundationProgress(facts({ partnerCount: 3 }), basicsDone, '2026-12-17').done, foundationProgress(facts({ partnerCount: 3 }), basicsDone, '2026-12-17').total);
// A counselor login sees none of the practice's steps.
assert.ok(!order(facts({ isCounselor: true, caseloads: [row('Ana', 20, 40)] })).some((k) => k.includes('partners') || k.startsWith('full-')));
assert.match(stepReason({ tier: 5, step: 'referred' }, 'open'), /plenty of open spots/);
// ---- the Fill Plan picks the next step ----
const { planMonth, applyPlan } = await import('../supabase/functions/_shared/marketingSteps.ts');
const people = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Partner ${i}`, status: 'active', archived_at: null, ...o }));
const top = ({ partners = people(6), contacted = 0, status = basicsDone, current = 10, extra = [], ...o } = {}) => {
  const fx = facts({ partnerCount: partners.length, caseloads: [row('Ana', 20, current)], ...o });
  const m = planMonth({ plan: plan({ current, full: 40 }), facts: fx, status, custom: [], partners, lastContact: new Map(partners.slice(0, contacted).map((x) => [x.id, '2026-12-03'])) });
  const cands = [...extra, ...libraryCandidates(fx), ...(m.outreach ? [m.outreach] : [])];
  return { ...m, list: applyPlan(rankSteps(cands, status, fx.today, fx.band), m.actions) };
};
let t = top();
assert.equal(t.list[0].key, 'plan:outreach:2026-12:p0');
assert.match(stepReason(t.list[0], 'open'), /reached 0 of 6 partners/);
// Whichever is furthest behind goes next, so one of the three can't crowd out the others.
t = top({ contacted: 2 });
assert.equal(t.list[0].step, 'found');
const foundDone = new Map([...basicsDone, ['gbp-post', { step_key: 'gbp-post', status: 'done', done_at: '2026-12-05T12:00:00Z', snoozed_until: null, counselor_page_id: null }]]);
assert.equal(top({ contacted: 2, status: foundDone }).list[0].key, 'plan:outreach:2026-12:p2');
// All three done: the usual order again.
t = top({ contacted: 6, status: foundDone });
assert.ok(!t.list.some((c) => c.planNote) && t.list.length > 0);
// "Not now" on one partner rests the outreach for the week.
const rest = new Map([...basicsDone, ['plan:outreach:2026-12:p0', { step_key: 'plan:outreach:2026-12:p0', status: 'snoozed', done_at: null, snoozed_until: '2026-12-24', counselor_page_id: null }]]);
assert.equal(top({ status: rest }).outreach, null);
// Someone set aside on Today doesn't come straight back under another name.
const aside = new Map([...basicsDone, ['move:p-p0', { step_key: 'move:p-p0', status: 'snoozed', done_at: null, snoozed_until: '2026-12-24', counselor_page_id: null }]]);
assert.equal(top({ status: aside }).outreach.key, 'plan:outreach:2026-12:p1');
// A follow-up already set for later is left alone.
assert.equal(top({ partners: people(6, { next_follow_up: '2026-12-29' }) }).outreach, null);
// People waiting and quick replies still come first; fewer than 3 partners asks for those.
assert.equal(top({ extra: [{ key: 'move:w-1', step: 'booked', tier: 1, done: 'auto', score: 1 }] }).list[0].key, 'move:w-1');
assert.equal(top({ status: new Map(), business: { lead_auto_reply_enabled: false, google_maps_url: 'x' } }).list[0].key, 'auto-reply');
assert.equal(top({ partners: people(1), status: new Map() }).list[0].key, 'gbp-main-category'); // 1 of 3 beats 0 of 1, so Google is next
assert.equal(top({ partners: [], status: new Map() }).list[0].key, 'first-partners');
// Full: the availability fix and a thank-you, never a hunt for partners.
t = top({ current: 40 });
assert.deepEqual(t.actions.map((a) => a.key), ['partners', 'availability']);
assert.ok(t.list.slice(0, 2).some((c) => c.libraryKey === 'full-availability'));

// ---- the Monday email ----
const { composeDigest } = await import('../supabase/functions/_shared/weeklyDigest.ts');
const { weeklySteps } = await import('../supabase/functions/_shared/marketingSteps.ts');
const mail = (plan) => composeDigest({ now: new Date('2026-12-21T13:30:00Z'), site: 'https://example.org', partners: [], health: [], referralsByPartner: [], unlinked: 0, steps: weeklySteps(facts(), new Map(), []), plan, test: false });
const line = "You have 30 open spots. Aim for 8 inquiries a month. You've had 3 so far this month.";
assert.ok(mail(line).text.includes(`YOUR STEP THIS WEEK\n${line}\n\nAdd your first 3 referral partners`));
assert.ok(mail(line).html.includes("You've had 3 so far"));
assert.ok(!/Aim for|undefined|null/.test(mail(null).text + mail(null).html));
// Talk kit (0105): the talk step comes back as often as the practice chose.
const talkDone = new Map([['next-talk', { step_key: 'next-talk', status: 'done', done_at: '2026-08-01T12:00:00Z', snoozed_until: null, counselor_page_id: null }]]);
const talk = (months) => libraryCandidates(facts({ business: { lead_auto_reply_enabled: true, google_maps_url: 'x', talk_cadence_months: months } })).find((c) => c.key === 'next-talk');
assert.equal(talk(undefined).repeatDays, 91);
assert.equal(talk(6).repeatDays, 182);
assert.equal(talk(12).repeatDays, 365);
assert.equal(talk(3).link.href, '/admin/referral-partners/?talk=1');
// Done on Aug 1: back by Dec 17 every 3 months, not yet every 6 months.
assert.ok(order(facts({ business: { lead_auto_reply_enabled: true, google_maps_url: 'x', talk_cadence_months: 3 } }), talkDone).includes('next-talk'));
assert.ok(!order(facts({ business: { lead_auto_reply_enabled: true, google_maps_url: 'x', talk_cadence_months: 6 } }), talkDone).includes('next-talk'));
console.log('Fill Plan checks passed.');
