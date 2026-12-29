// npm run test:publishing
import assert from 'node:assert/strict';
import { articleState, googleTitle, headline, isWaitingArticle, practiceToday, saveProblem, usDate } from '../src/lib/articlePublishing.ts';

// 9 pm in Louisville is already tomorrow in UTC.
assert.equal(practiceToday(new Date('2026-12-30T02:00:00Z')), '2026-12-29');
assert.equal(practiceToday(new Date('2026-07-01T03:59:00Z')), '2026-06-30');
assert.equal(practiceToday(new Date('2026-07-01T04:00:00Z')), '2026-07-01');

const T = '2026-12-29';
const post = (status, date_published) => ({ status, date_published, page_type: 'Blog Post' });
assert.equal(articleState(post('in-progress', '2026-01-01'), T), 'draft');
assert.equal(articleState(post('content-complete', '2026-12-29'), T), 'live');
assert.equal(articleState(post('content-complete', '2026-12-30'), T), 'scheduled');
assert.equal(articleState(post('content-complete', null), T), 'live');
assert.equal(articleState(null, T), 'draft');
assert.equal(isWaitingArticle(post('content-complete', '2027-01-06'), T), true);
assert.equal(isWaitingArticle({ ...post('content-complete', '2027-01-06'), page_type: 'Service Page' }, T), false);

// A Google title someone wrote survives any edit, even a new title.
const written = { title: 'How to Repair After a Fight: What Couples Get Wrong', h1: null, meta_title: 'How to Repair After a Fight | Freedom Counseling' };
assert.equal(googleTitle(written.title, 'Freedom Counseling Services', written), written.meta_title);
assert.equal(googleTitle('A new title', 'Freedom Counseling Services', written), written.meta_title);
// One we made follows the title, and is left alone when the title is.
const made = { title: 'Old', h1: 'Old', meta_title: 'Old | Blog' };
assert.equal(googleTitle('Old', 'Sample', made), 'Old | Blog');
assert.equal(googleTitle('New', 'Sample', made), 'New | Sample');
assert.equal(googleTitle('New', 'Sample', { ...made, meta_title: 'Old | Sample' }), 'New | Sample');
assert.equal(googleTitle('New', 'Sample', null), 'New | Sample');
assert.equal(googleTitle('New', '', null), 'New');
assert.equal(headline('New', made), 'New');
assert.equal(headline('New', { ...made, h1: 'Custom' }), 'Custom');

const full = { title: 'T', address: 't', topic: 'Anxiety', description: 'D', hasWords: true, author: 'Dana', date: T, hasPhoto: false, photoDescription: '' };
const blank = { title: '', address: '', topic: '', description: '', hasWords: false, author: '', date: '', hasPhoto: true, photoDescription: '' };
assert.ok(saveProblem(blank, 'draft'));
assert.equal(saveProblem({ ...blank, title: 'T' }, 'draft'), null);
assert.equal(saveProblem(full, 'publish', 'draft', T), null);
for (const key of ['title', 'address', 'topic', 'description', 'author', 'date']) assert.ok(saveProblem({ ...full, [key]: '' }, 'publish', 'draft', T), key);
assert.ok(saveProblem({ ...full, hasWords: false }, 'publish', 'draft', T));
assert.ok(saveProblem({ ...full, hasPhoto: true }, 'publish', 'draft', T));
assert.equal(saveProblem({ ...full, date: '2027-01-06' }, 'publish', 'draft', T), null);
assert.equal(saveProblem({ ...full, date: '2027-01-06' }, 'publish', 'scheduled', T), null);
assert.match(saveProblem({ ...full, date: '2027-01-06' }, 'publish', 'live', T), /already on your website/);
assert.equal(usDate('2027-01-06'), '01/06/2027');
console.log('Article publishing rules: all checks passed.');
