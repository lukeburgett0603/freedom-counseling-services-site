// npm run test:articles (with the article helper's checks)
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith('.'))return n(s+'.ts',c);throw e}}`));
const { dueText, draftNeeds, freeAddress, groupArticles, plannedStatus, searchText } = await import('../src/lib/articleList.ts');

const T = '2026-12-29';
const item = (id, o = {}) => ({ id, title: id, keyword: null, search_volume: null, priority: null, target_question: null, content_type: 'blog_post', linked_page_id: null, category: null, status: 'idea', assigned_to: null, due_date: null, notes: null, ...o });
const post = (id, o = {}) => ({ id, title: id, slug: id, category: 'A', status: 'content-complete', date_published: '2026-12-01', meta_description: 'd', copy: 'w', author_name: 'Dana', images: {}, created_by: null, ...o });

const g = groupArticles(
  [
    item('later'),
    item('soon', { due_date: '2027-01-05', assigned_to: 'u' }),
    item('late', { due_date: '2026-12-21' }),
    item('drafting', { linked_page_id: 'd1', status: 'drafted' }),
    item('drafting-again', { linked_page_id: 'd1' }),
    item('is-live', { linked_page_id: 'l1', status: 'drafted' }),
    item('elsewhere', { status: 'published' }),
    item('page', { content_type: 'service_page', due_date: '2026-12-30' }),
    item('page-done', { content_type: 'update_existing_page', status: 'published' }),
    item('started-elsewhere', { status: 'drafted' }),
    item('undecided', { content_type: 'undecided' }),
  ],
  [post('l1'), post('l2', { date_published: '2026-12-10' }), post('d1', { status: 'in-progress' }), post('d2', { status: 'in-progress' }), post('s1', { date_published: '2027-01-06' })],
  T
);
assert.deepEqual(g.next.map((w) => w.item?.id ?? w.post.id), ['late', 'soon', 'drafting', 'started-elsewhere', 'd2']);
assert.deepEqual(g.ideas.map((i) => i.id), ['later', 'undecided']);
assert.deepEqual(g.pages.map((i) => i.id), ['page']);
assert.deepEqual(g.live.map((p) => p.id), ['l2', 'l1']);
assert.deepEqual(g.scheduled.map((p) => p.id), ['s1']);
assert.deepEqual(g.finished.map((i) => i.id), ['elsewhere', 'page-done']);

assert.deepEqual(dueText(item('x', { due_date: '2026-12-21' }), T), { text: 'Overdue, was due 12/21/2026', tone: 'bad' });
assert.deepEqual(dueText(item('x', { due_date: T }), T), { text: 'Due 12/29/2026', tone: 'warn' });
assert.deepEqual(dueText(item('x', { due_date: '2027-01-06' }), T, true), { text: 'Draft started, due 01/06/2027', tone: '' });
assert.equal(dueText(null, T, true).text, 'Draft started');
assert.equal(draftNeeds(post('x')), 'Ready to publish');
assert.equal(draftNeeds(post('x', { meta_description: null })), 'Still needs a Google description');
assert.equal(draftNeeds(post('x', { meta_description: null, category: null, copy: '' })), 'Still needs its words, a Google description and a topic');
assert.equal(searchText(item('x', { search_volume: 1260 })), 'Searched about 1,260 times a month');
assert.equal(plannedStatus('idea', 'u', null), 'assigned');
assert.equal(plannedStatus('assigned', null, null), 'idea');
assert.equal(plannedStatus('drafted', null, null), 'drafted');
assert.equal(freeAddress('Grief at Work?', []), 'grief-at-work');
assert.equal(freeAddress("What's next", ['whats-next', '/whats-next-2/']), 'whats-next-3');
assert.equal(freeAddress('???', []), 'article');
console.log('Article list checks passed.');
