// Checks the slip rule and "What to work on" (src/lib/pageWork.ts).
// Run: npm run test:pages
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith('.'))return n(s+'.ts',c);throw e}}`));
const { currentSlip, weekly, rankingUrl } = await import('../supabase/functions/_shared/searchSlips.ts');
const { sortPageWork, placeText, pageForUrl, usDay } = await import('../src/lib/pageWork.ts');

const START = Date.parse('2026-10-26T12:00:00Z');
const run = (list, url = null) => list.map((position, i) => ({ position, checked_at: new Date(START + i * 7 * 86400000).toISOString(), ranking_url: position ? url : null }));

// A steady search, and one good week, aren't slips.
assert.equal(currentSlip(run([4, 4, 5, 4, 5])), null);
assert.equal(currentSlip(run([4, 4, 4, 9, 4])), null);
// Too little history to say.
assert.equal(currentSlip(run([4, 9, 9])), null);
// The usual spot is kept from before the slip, however long it lasts.
const long = currentSlip(run([6, 6, 6, 6, 14, 15, 14, 14, 14, 14, 14]));
assert.deepEqual([long.usual, long.now, long.weeks, long.since], [6, 14, 7, '2026-11-23']);
// Falling off Google's list counts; a search that never ranked doesn't.
assert.equal(currentSlip(run([6, 6, 6, 6, null])).now, null);
assert.equal(currentSlip(run([null, null, null, null, null])), null);
assert.equal(currentSlip(run([45, 45, 45, 45, 60])), null);
// Recovering and slipping again starts a new count.
assert.equal(currentSlip(run([6, 6, 6, 12, 6, 6, 12])).weeks, 1);
// Two checks a day apart are one week; a missed week still counts.
const close = [...run([6, 6, 6, 6, 12]), { position: 13, checked_at: new Date(START + 29 * 86400000).toISOString() }];
assert.equal(weekly(close).length, 5);
assert.equal(currentSlip(close).weeks, 1);
const gap = [...run([6, 6, 6, 6, 12]), { position: 13, checked_at: new Date(START + 42 * 86400000).toISOString() }];
assert.equal(currentSlip(gap).weeks, 3);

// One week of Google showing the homepage doesn't move a search to another page.
assert.equal(rankingUrl([...run([6, 6, 6], '/a'), { position: 9, checked_at: '2027-01-01T00:00:00Z', ranking_url: '/' }]), '/a');

assert.deepEqual(placeText(14, 6), { text: 'Page 2 on Google, was page 1', tone: 'bad' });
assert.deepEqual(placeText(9, 4), { text: '#9 on Google, was #4', tone: 'warn' });
assert.equal(placeText(null, 4).tone, 'bad');
assert.equal(placeText(5, 4).tone, 'good');
assert.equal(usDay('2026-12-07T01:00:00Z'), '12/07/2026');

const page = (id, slug, o = {}) => ({ id, title: id, slug, page_type: 'Service Page', focus_keyword: null, status: 'content-complete', ...o });
const pages = [page('home', 'home', { page_type: 'Homepage' }), page('couples', 'couples-counseling'), page('anxiety', 'anxiety-counseling'), page('contact', 'contact'), page('grief', 'grief-counseling', { focus_keyword: 'Grief counseling anytown' }), page('new', 'new-page', { status: 'placeholder' })];
assert.equal(pageForUrl('https://x.org/couples-counseling/?a=1', pages).id, 'couples');
assert.equal(pageForUrl('https://x.org/', pages).id, 'home');
assert.equal(pageForUrl('https://x.org/nope/', pages), null);

const kw = (id, keyword, search_volume) => ({ id, keyword, search_volume });
const searches = [kw('1', 'couples counseling anytown', 590), kw('2', 'anxiety therapist anytown', 320), kw('3', 'grief counseling anytown', 170), kw('4', 'panic therapy anytown', 20), kw('5', 'teen therapist anytown', 140)];
const slipping = [6, 6, 6, 6, 14, 14];
const rank = (id, list, url) => run(list, url).map((r) => ({ ...r, target_keyword_id: id }));
const ranks = [...rank('1', slipping, 'https://x.org/couples-counseling/'), ...rank('2', slipping, 'https://x.org/anxiety-counseling/'), ...rank('4', slipping, 'https://x.org/anxiety-counseling/'), ...rank('3', slipping, null), ...rank('5', [null, null, null], null)];
const guide = (o) => ({ id: o.page_id, status: 'ready', searches: [{ search: 'Couples counseling anytown', volume: 590, usual: 6, now: 11 }], guide: { fixes: [] }, done_fixes: [], watch_reason: null, down_since: '2026-11-23', fixed_at: null, check_on: null, ...o });
const idea = (id, o) => ({ id, title: id, keyword: null, search_volume: null, content_type: 'service_page', status: 'idea', linked_page_id: null, ...o });
const w = sortPageWork({
  pages, searches, ranks,
  guides: [guide({ page_id: 'couples' }), guide({ page_id: 'contact', status: 'fixed' }), guide({ page_id: 'gone' }), guide({ page_id: 'home', status: 'closed' })],
  ideas: [idea('teen', { keyword: 'Teen therapist anytown', search_volume: 140 }), idea('emdr', { keyword: 'emdr anytown', search_volume: 300 }), idea('faq', { content_type: 'update_existing_page', linked_page_id: 'couples' }), idea('done', { status: 'published' }), idea('post', { content_type: 'blog_post' }), idea('made', { linked_page_id: 'grief' }), idea('begun', { linked_page_id: 'new' })],
});
assert.deepEqual(w.fix.map((x) => x.page.id), ['couples']);
assert.equal(w.fix[0].guide.searches[0].now, 14, 'the newest weekly check wins over the filed number');
assert.deepEqual(w.fixed.map((x) => x.page.id), ['contact']);
// One line per page, never a page that already has a guide.
assert.deepEqual(w.dips.map((d) => d.page.id), ['anxiety', 'grief']);
assert.equal(w.dips[0].search, 'anxiety therapist anytown');
assert.deepEqual(w.create.map((c) => [c.idea.id, c.tracked]), [['emdr', false], ['teen', true]]);
assert.deepEqual(w.planned.map((p) => p.idea.id), ['faq', 'begun']);
console.log('Page work checks passed.');
