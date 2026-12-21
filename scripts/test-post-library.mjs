// Google profile post library (half-done steps, piece 2).
// npm run test:posts
import assert from 'node:assert/strict';
import { postsForMonth, postsForYear } from '../src/lib/postLibrary.ts';

const counselor = (name, specialties, availability = 'accepting', extra = {}) => ({
  name, credentials: 'LPC', slug: name.split(' ')[0].toLowerCase(), specialties: specialties.map((label) => ({ label, page_slug: null })),
  modalities: [], availability, telehealth: true, ...extra,
});
const base = {
  practice: 'Sample Counseling', city: 'Anytown', state: 'KY',
  services: [
    { title: 'Anxiety Counseling', slug: 'anxiety-counseling', description: 'Anxiety counseling in Anytown. Sessions are {rate_range}.' },
    { title: 'Grief Counseling', slug: 'grief-counseling', description: null },
  ],
  counselors: [counselor('Dana Ellis, LPC', ['Anxiety', 'Grief']), counselor('Sam Reed, LCSW', ['Depression'], 'not_accepting')],
  rateRange: '$100 to $150',
  articles: [{ title: 'Grief after a sudden loss', slug: 'grief-after-sudden-loss', description: 'What helps in the first weeks.', author: 'Dana Ellis', published: '2026-12-01' }],
  contactSlug: 'contact', feesSlug: null, today: '2026-12-21',
};

// Every month of the year has two posts, never an em-dash, a phone number, or a promise word.
const year = postsForYear(base);
assert.equal(year.length, 12);
assert.equal(year[0].label, 'December 2026');
for (const m of year) {
  assert.equal(m.posts.length, 2, m.label);
  for (const p of m.posts) {
    assert.ok(!/[—–]/.test(p.body + p.title), `dash in ${p.key}`);
    assert.ok(!/\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/.test(p.body), `phone in ${p.key}`);
    assert.ok(!/\b(guarantee|you'll get|cure|results)\b/i.test(p.body), `promise in ${p.key}`);
    assert.ok(!/\{\w+\}/.test(p.body), `unfilled word in ${p.key}`);
    assert.ok(p.body.split(/\s+/).length <= 120, `too long: ${p.key}`);
    assert.ok(p.button === 'Book' ? p.key === 'practice-openings' : p.button === 'Learn more');
  }
  // The two posts are never the same kind of post twice in one month.
  assert.notEqual(m.posts[0].key, m.posts[1].key);
}

// September keeps 988; no faith lines anywhere.
const sep = postsForMonth(2027, 8, base)[0];
assert.ok(sep.body.includes('call or text 988'));
assert.ok(!year.flatMap((m) => m.posts).some((p) => /\b(God|faith|pray|Christ)/i.test(p.body)));

// June: Men's Health only when the practice lists work with men; otherwise two practice posts.
assert.ok(postsForMonth(2027, 5, base).every((p) => p.kind === 'practice'));
const men = { ...base, counselors: [...base.counselors, counselor('Luke Burgett, LPCA', ["Men's Issues"])] };
assert.equal(postsForMonth(2027, 5, men)[0].key, 'season-6-mens-health');

// February: couples practices get the couples post linked to their page; others get loneliness.
assert.equal(postsForMonth(2027, 1, base)[0].key, 'season-2-loneliness');
const couples = { ...base, services: [...base.services, { title: 'Couples Counseling', slug: 'couples-counseling', description: null }] };
const feb = postsForMonth(2027, 1, couples)[0];
assert.equal(feb.key, 'season-2-couples');
assert.equal(feb.link, 'couples-counseling');
assert.ok(feb.body.includes('Sample Counseling sees couples in Anytown and online.'));

// Links go to the matching service page, or the homepage.
assert.equal(postsForMonth(2027, 10, base)[0].link, 'grief-counseling');
assert.equal(postsForMonth(2027, 0, base)[0].link, '');

// The practice posts rotate and skip what doesn't apply.
const kinds = year.map((m) => m.posts.filter((p) => p.kind === 'practice')[0].key.split('-').slice(0, 2).join('-'));
assert.ok(new Set(kinds).size >= 5, kinds.join(' '));
const allPractice = year.flatMap((m) => m.posts).filter((p) => p.kind === 'practice');
const openings = allPractice.find((p) => p.key === 'practice-openings');
assert.ok(openings, 'openings post appears');
assert.ok(openings.body.includes('Dana focuses on anxiety and grief.'));
assert.ok(!openings.body.includes('Sam focuses'), 'full counselors are left out');
assert.equal(openings.link, 'contact');
// Nobody has openings: no openings post.
const full = { ...base, counselors: base.counselors.map((c) => ({ ...c, availability: 'not_accepting' })) };
assert.ok(!postsForYear(full).flatMap((m) => m.posts).some((p) => p.key === 'practice-openings'));
// Article only within 60 days.
const old = { ...base, articles: [{ ...base.articles[0], published: '2026-09-01' }] };
assert.ok(!postsForYear(old).flatMap((m) => m.posts).some((p) => p.key.startsWith('practice-article')));
// Price words in a page description are filled in.
const svc = allPractice.find((p) => p.key === 'practice-service-anxiety-counseling');
if (svc) assert.ok(svc.body.includes('Sessions are $100 to $150.'));
// No fees: no fees post. No telehealth: no telehealth post.
const bare = { ...base, rateRange: null, counselors: base.counselors.map((c) => ({ ...c, telehealth: false })) };
const bareKeys = postsForYear(bare).flatMap((m) => m.posts).map((p) => p.key);
assert.ok(!bareKeys.includes('practice-fees') && !bareKeys.includes('practice-telehealth'));
assert.ok(!postsForYear(bare).flatMap((m) => m.posts).some((p) => / and online/.test(p.body)));

console.log('Post library: all checks passed.');
