// Checks the Search rankings rules (src/lib/searchRankings.ts).
// Run: npm run test:rankings
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith('.'))return n(s+'.ts',c);throw e}}`));
const { byBestSpot, counts, coveringPage, lastingSlip, linkFrom, linksTo, nameFor, newSearches, pageRows, searchRows, trend, weeksNear } = await import('../src/lib/searchRankings.ts');
const { placeWords } = await import('../supabase/functions/_shared/searchTargets.ts');

const START = Date.parse('2026-10-05T13:00:00Z');
const page = (id, title, focus_keyword = null, o = {}) => ({ id, title, slug: id, page_type: 'Service Hub', status: 'content-complete', focus_keyword, ...o });
const pages = [
  page('home', 'Home', 'riverbend counseling', { page_type: 'Homepage' }),
  page('anxiety', 'Anxiety Counseling', 'anxiety therapist anytown'),
  page('depression', 'Depression Counseling', 'depression therapist anytown'),
  page('couples', 'Couples Counseling', 'couples counseling anytown'),
  page('erp', 'OCD Treatment (ERP)', 'ocd therapist anytown'),
  page('teen', 'Teen Counseling', 'teen counseling', { status: 'placeholder' }),
  page('blog', 'Articles', null, { page_type: 'Blog Index' }),
  page('sad', 'Is it sadness or depression?', 'sadness or depression', { page_type: 'Blog Post', category: 'Depression Counseling' }),
];
let n = 0;
const ranks = [];
const search = (keyword, spots, slug, o = {}) => {
  const id = `s${++n}`;
  spots?.forEach((position, i) => ranks.push({ target_keyword_id: id, position, checked_at: new Date(START + i * 7 * 86400000).toISOString(), ranking_url: position ? `https://x.example/${slug}/` : null }));
  return { id, keyword, search_volume: 100, status: 'active', ...o };
};
const place = placeWords('Anytown');

// Is there a page about it already? Wording, town and "near me" don't matter.
const covers = (s) => coveringPage(s, pages, place)?.id ?? null;
assert.equal(covers('anxiety counselor near me'), 'anxiety');
assert.equal(covers('marriage counselors anytown'), 'couples');
assert.equal(covers('exposure and response prevention'), 'erp');
assert.equal(covers('counselors near me'), 'home');
assert.equal(covers('therapist for anxiety and depression'), 'anxiety', 'a page for each needs no third page');
assert.equal(covers('emdr therapy'), null);
assert.equal(covers('pastor burnout'), null);
assert.equal(coveringPage('female therapist', [page('w', 'Jane', "women's counselor")], place)?.id, 'w');

const searches = [
  search('anxiety therapist anytown', [5, 5, 5, 5, 5, 5, 5, 4], 'anxiety'),
  search('anxiety help', [30, 30, 28, 25, 20, 18, 16, 14], 'anxiety'),
  search('depression therapist anytown', [17, 16, 14, 12, 12, 12, 13, 12], 'depression'),
  search('couples counseling anytown', [6, 6, 5, 6, 13, 14, 14, 15], 'couples', { search_volume: 500 }),
  search('ocd therapist anytown', [22, 21, 20, 20, 20, 20, 20, null], 'erp'),
  search('emdr therapy anytown', [null, null, null, null], ''),
  search('emdr therapist near me', [null, null, null, null], ''),
  search('teen counseling', [null, null, null, null], ''),
  search('grief counseling', null, '', { status: 'paused' }),
];
const rows = searchRows({ searches, ranks, pages, town: 'Anytown' });
const by = (k) => rows.find((r) => r.search.keyword === k);

assert.equal(by('anxiety help').how, 'shown');
assert.equal(by('emdr therapy anytown').page, null);
assert.equal(by('teen counseling').draft.id, 'teen');
// One missed week isn't "not yet", and isn't a lasting slip.
const missed = by('ocd therapist anytown');
assert.deepEqual([missed.now, missed.missedThisWeek, missed.usual, lastingSlip(missed)], [null, true, 20, null]);
assert.equal(lastingSlip(by('couples counseling anytown')).since, '2026-11-02');

const c = counts(rows);
assert.deepEqual([c.tracked, c.top3, c.page1, c.missing, c.missedThisWeek], [8, 0, 1, 4, 1], 'paused searches stay out of every count');
assert.equal([...rows].sort(byBestSpot)[0].search.keyword, 'anxiety therapist anytown');
assert.equal([...rows].sort(byBestSpot).at(-1).search.status, 'paused');

// One row per page, in exactly one group.
let g = pageRows(rows, []);
assert.deepEqual(g.first.map((r) => [r.page.id, r.say]), [['depression', '2 spots from page 1']]);
assert.deepEqual(g.page1.map((r) => [r.page.id, r.rows.length]), [['anxiety', 2]]);
assert.deepEqual(g.waiting.map((r) => [r.page.id, r.kind]), [['couples', 'slipped'], ['erp', 'dipped']], 'no guide yet means nothing to change yet');
// With a guide ready it leads the list. Once fixed, it waits.
const guide = (status) => ({ id: 'g', page_id: 'couples', status, searches: [{ search: 'couples counseling anytown', volume: 500, usual: 6, now: 14 }], guide: {}, done_fixes: [], watch_reason: null, down_since: '2026-11-02', fixed_at: '2026-12-01T00:00:00Z', check_on: '2026-12-29' });
g = pageRows(rows, [guide('ready')]);
assert.deepEqual(g.first.map((r) => [r.page.id, r.kind, r.sub]), [['couples', 'guide', 'Down since 11/02/2026'], ['depression', 'near', 'Up from #17 in 7 weeks']]);
g = pageRows(rows, [guide('fixed')]);
assert.equal(g.waiting.find((r) => r.page.id === 'couples').say, 'Fixed 12/01/2026');
g = pageRows(rows, [guide('closed')]);
assert.equal(g.waiting[0].kind, 'slipped');

assert.equal(weeksNear([9, 12, 14, 13]), 3);
assert.equal(weeksNear([12, null, 13]), 1);
assert.equal(trend([12, 12, 13]).text, 'Holding steady');
assert.equal(trend([null, null, 27]).text, 'Started showing up this week');

// Pages to link from: same topic, and not linked already.
const text = (id, words) => ({ ...pages.find((p) => p.id === id), category: pages.find((p) => p.id === id).category ?? null, text: words });
const words = [text('anxiety', 'Anxiety and depression often show up together. Depression can hide, and depression lifts.'), text('sad', 'How to tell.'), text('couples', 'Talk more.'), text('depression', 'depression depression depression')];
assert.deepEqual(linkFrom(pages[2], words, 'Anytown').map((t) => t.id), ['sad', 'anxiety']);
words[1].text = 'See our [depression page](/depression/).';
assert.deepEqual(linkFrom(pages[2], words, 'Anytown').map((t) => t.id), ['anxiety']);
assert.equal(linksTo('[a](/depression-in-teens/)', 'depression'), false);
assert.equal(linksTo('[a](https://www.x.example/depression)', 'depression'), true);

// New searches: one per topic, never one a page or a draft covers.
const gaps = [['signs of burnout in teachers', 140], ['signs of burnout in teachers', 140], ['anxiety counselor', 90], ['emdr therapists', 50]].map(([keyword, search_volume], i) => ({ keyword, search_volume, competitor_domain: `c${i}.example` }));
const fresh = newSearches({ rows, gaps, pages, ranks, town: 'Anytown' });
assert.deepEqual(fresh.noPage.map((x) => [x.row.search.keyword, x.others]), [['emdr therapy anytown', ['emdr therapist near me']]]);
assert.deepEqual(fresh.others.map((x) => x.keyword), ['signs of burnout in teachers']);
assert.equal(nameFor('emdr therapy near me', place), 'EMDR Therapy');
assert.equal(nameFor('counseling for teens anytown, ky', place), 'Counseling for Teens');

// A site built somewhere else has no pages here: Google's addresses name them.
const elsewhere = searchRows({ searches, ranks, pages: [], town: 'Anytown' });
assert.equal(elsewhere[0].page.title, 'Anxiety');
console.log('search rankings: all checks passed');
