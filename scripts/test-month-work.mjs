// Checks "What we found and did" (src/lib/monthWork.ts). Run: npm run test:month
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith('.'))return n(s+'.ts',c);throw e}}`));
const { monthWork, moved, shiftMonth, monthName, dayOf } = await import('../src/lib/monthWork.ts');

const empty = { month: '2026-12', today: '2027-01-10', ranks: [], guides: [], ideas: [], changes: [], items: [], articles: [], newPages: [], posts: [], links: [], talks: [], steps: [], roles: new Map([['a', 'agency'], ['o', 'owner']]) };
const run = (o) => monthWork({ ...empty, ...o });

assert.equal(shiftMonth('2027-01', -1), '2026-12');
assert.equal(shiftMonth('2026-12', 1), '2027-01');
assert.equal(monthName('2026-12'), 'December 2026');
// The practice's day, not UTC's: 2 AM UTC on January 1 is still December.
assert.equal(dayOf('2027-01-01T02:00:00Z'), '2026-12-31');
assert.deepEqual([moved(14, 6), moved(11, 12), moved(6, 9), moved(null, 40), moved(5, null)], ['up', 'same', 'down', 'up', 'down']);

// A quiet month is empty, not an error.
assert.deepEqual(run({}), { searches: 0, checks: 0, slipped: 0, found: [], done: [], after: [], checked: { up: 0, same: 0, down: 0, unclear: 0 } });

// Weekly checks, and a week when many searches dipped.
const weeks = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'];
const ranks = (rows) => rows.flatMap((list, k) => list.map((position, w) => ({ target_keyword_id: `k${k}`, position, checked_at: `${weeks[w]}T12:00:00Z` })));
const dip = [5, 5, 12, 6];
let r = run({ ranks: ranks([dip, dip, dip, [5, 5, 12, 12], [5, 5, 5, 5]]) });
assert.deepEqual([r.searches, r.checks], [5, 3]);
assert.equal(r.found.length, 1);
assert.deepEqual([r.found[0].title, r.found[0].under, r.found[0].line], ['4 searches dipped in the same week', 'Most were back by 12/21/2026', 'Nothing to fix']);
// Not "nothing to fix" when they stayed down, and too soon without a next check.
r = run({ ranks: ranks(Array(4).fill([5, 5, 12, 12])) });
assert.equal(r.found[0].line, 'Watching these');
r = run({ ranks: ranks(Array(4).fill([5, 5, 5, 12])) });
assert.equal(r.found[0].line, 'Too soon to tell');
// Three searches aren't a broad dip; neither are 4 of 40.
assert.equal(run({ ranks: ranks(Array(3).fill(dip)) }).found.length, 0);
assert.equal(run({ ranks: ranks([...Array(4).fill(dip), ...Array(36).fill([5, 5, 5, 5])]) }).found.length, 0);

const guide = { id: 'g', page_id: 'p', status: 'ready', searches: [{ search: 'couples counseling anytown', volume: 590, usual: 6, now: 14 }], guide: { fixes: [{ title: 'Say what it costs' }, { title: 'Walk through the first session' }] }, done_fixes: [], watch_reason: null, down_since: '2026-11-23', fixed_at: null, check_on: null, closed_at: null, result: null, result_positions: null, created_at: '2026-12-21T15:00:00Z', pages: { title: 'Couples Counseling' } };
r = run({ guides: [guide] });
assert.deepEqual([r.slipped, r.found[0].side, r.found[0].tone, r.found[0].lineSub], [1, "We're fixing this", 'bad', 'Down since 11/23/2026']);
assert.equal(run({ guides: [{ ...guide, status: 'closed', closed_at: '2026-12-28T15:00:00Z', result: 'recovered' }] }).found[0].side, 'Came back by itself');
assert.equal(run({ month: '2027-01', guides: [guide] }).found.length, 0);

// Fixed in December, checked in January.
const fixed = { ...guide, status: 'fixed', done_fixes: [0, 1], fixed_at: '2026-12-22T15:00:00Z', check_on: '2027-01-19', fixed_by_role: 'agency' };
r = run({ guides: [fixed] });
assert.deepEqual([r.done[0].title, r.done[0].line, r.done[0].lineSub, r.done[0].by], ['Couples Counseling page fixed', 'Say what it costs', 'And 1 more change', 'us']);
assert.deepEqual([r.after[0].line, r.after[0].side], ['Too soon to tell', 'We check it 01/19/2027']);
assert.equal(run({ month: '2027-01', guides: [fixed] }).after.length, 1); // still open this month
const closed = { ...fixed, status: 'closed', closed_at: '2027-01-19T15:00:00Z', result: 'still_down', result_positions: [{ search: 'couples counseling anytown', position: 18 }] };
r = run({ month: '2027-01', today: '2027-02-01', guides: [closed] });
assert.deepEqual([r.after.length, r.after[0].line, r.after[0].lineSub, r.after[0].tone, r.checked.down], [1, '#18 on Google, was #14', 'Moved down', 'bad', 1]);
assert.equal(run({ today: '2027-02-01', guides: [closed] }).after[0].side, 'Checked 01/19/2027');
assert.equal(run({ month: '2027-01', today: '2027-02-01', guides: [{ ...closed, result: 'unclear' }] }).checked.unclear, 1);

// Approved titles: done by us, then checked from the agents' numbers.
const change = { id: 's1', page_id: 'p', page_title: 'EMDR Therapy', field_name: 'meta_title', new_text: 'EMDR Therapy in Anytown', approved_at: '2026-12-04T15:00:00Z', will_check: true };
const word = { ...change, field_name: 'block:a.b', new_text: null };
r = run({ changes: [change, { ...word, id: 's2' }, { ...word, id: 's3' }] });
assert.deepEqual(r.done.map((d) => [d.title, d.line]), [['New Google title for EMDR Therapy', '"EMDR Therapy in Anytown"'], ['New words on EMDR Therapy', '2 sections changed']]);
r = run({ month: '2027-01', changes: [change], items: [{ kind: 'after', happened_on: '2027-01-04', search: 'emdr anytown', was: 12, now_at: 11, place: null, suggestion_id: 's1' }] });
assert.deepEqual([r.after.length, r.after[0].lineSub, r.checked.same, r.done.length], [1, 'No real change', 1, 0]);

// Waiting only when the agents will come back to it, and never forever.
const open = (o, x = {}) => run({ today: '2026-12-20', changes: [{ ...change, ...o }], ...x }).after;
assert.equal(open({})[0].side, 'We check it after 01/01/2027');
assert.equal(open({ will_check: false }).length, 0);
assert.equal(open({}, { month: '2027-03', today: '2027-03-01' }).length, 0);

// A title and description on one page the same day are one fix.
const pair = run({ today: '2026-12-20', changes: [change, { ...change, id: 's9', field_name: 'meta_description' }] }).after;
assert.deepEqual(pair.map((a) => a.under), ['New Google title and Google description 12/04/2026']);

// Google Maps, both ways.
const maps = (was, now_at) => run({ items: [{ kind: 'maps', happened_on: '2026-12-21', search: 'counseling anytown', was, now_at, place: 'Eastside', suggestion_id: null }] }).found[0];
assert.deepEqual([maps(null, 2).title, maps(null, 2).line], ['Moved up on Google Maps', "#2 with the map, wasn't shown"]);
assert.deepEqual([maps(2, null).tone, maps(2, null).line], ['bad', 'No longer with the map, was #2']);

// Who did it, and nothing from the future.
r = run({
  articles: [{ title: 'A', date_published: '2026-12-10', author_name: 'Dana Ellis', created_by: 'o' }, { title: 'B', date_published: '2026-11-30', author_name: null, created_by: 'o' }],
  posts: [{ posted_at: '2026-12-02T15:00:00Z', posted_by: 'a' }, { posted_at: '2026-12-09T15:00:00Z', posted_by: 'a' }],
  links: [{ name: 'Chamber', live_on: '2026-12-11', owner_party: 'agency' }],
  steps: [{ title: 'Check your categories', done_at: '2026-12-12T15:00:00Z', done_by: 'gone' }],
});
assert.deepEqual(r.done.map((d) => [d.title, d.side]), [['Check your categories', ''], ['New link to your website', 'We did this'], ['Article published', 'Your practice did this'], ['Posted 2 times on your Google profile', 'We did this']]);
assert.equal(run({ today: '2026-12-05', articles: [{ title: 'A', date_published: '2026-12-10', author_name: null, created_by: 'o' }] }).done.length, 0);
console.log('month work checks passed');
