// Checks for the article helper (src/lib/articleHelper.ts). npm run test:articles
import assert from 'node:assert/strict';
import {
  answersToMarkdown, defaultKind, questionFor, titleKeepsQuestion, titleNotes, mainWords, wordCount,
  KIND_QUESTIONS, TITLE_KEEP_QUESTION, TITLE_TOO_LONG, hasAnyAnswer,
} from '../src/lib/articleHelper.ts';

// Kind picked from the plan item, unless one was saved.
assert.equal(defaultKind(null, 'How do I know if I need couples counseling?'), 'answer');
assert.equal(defaultKind(null, '  '), 'teach');
assert.equal(defaultKind({ kind: 'teach' }, 'A question?'), 'teach');
assert.equal(questionFor(null, 'Grief in teens'), 'Grief in teens');

// Five questions each, approved headings.
for (const k of ['answer', 'teach']) assert.equal(KIND_QUESTIONS[k].questions.length, 5);
assert.deepEqual(KIND_QUESTIONS.answer.questions.map((q) => q.heading('Sample Counseling Group')), [
  'What people often get wrong', 'What we talk about early on', 'One thing to try this week', 'When to talk to a counselor', 'How Sample Counseling Group can help',
]);
assert.deepEqual(KIND_QUESTIONS.teach.questions.map((q) => q.heading('Sample Counseling Group')), [
  'What it is', 'How it shows up', 'What helps', 'When to get more help', 'How Sample Counseling Group can help',
]);

// Opening first, no heading; blank answers leave their section out.
const md = answersToMarkdown('answer', { opening: ' Yes, often.  ', q1: '', q3: 'Take a walk.', q5: 'We go slow.' }, 'Sample Counseling Group');
assert.equal(md, 'Yes, often.\n\n## One thing to try this week\n\nTake a walk.\n\n## How Sample Counseling Group can help\n\nWe go slow.');
assert.equal(answersToMarkdown('teach', {}, 'X'), '');
assert.equal(hasAnyAnswer({ q1: '  ' }), false);
assert.equal(hasAnyAnswer({ q2: 'a' }), true);

// Title checks.
const q = 'How do I know if I need couples counseling?';
assert.deepEqual(mainWords(q), ['know', 'need', 'couples', 'counseling']);
assert.equal(titleKeepsQuestion(q, q), true);
assert.equal(titleKeepsQuestion('Do we need couples counselling? How to know', q), true);
assert.equal(titleKeepsQuestion('Five signs your marriage is struggling', q), false);
assert.deepEqual(titleNotes('answer', 'Five signs your marriage is struggling', q), [TITLE_KEEP_QUESTION]);
assert.deepEqual(titleNotes('teach', 'Five signs your marriage is struggling', q), []);
assert.deepEqual(titleNotes(null, 'x'.repeat(61), ''), [TITLE_TOO_LONG]);
assert.deepEqual(titleNotes('answer', '', q), []);

assert.equal(wordCount('  one two\nthree '), 3);
assert.equal(wordCount(''), 0);

// No em dashes in anything the counselor reads.
const all = JSON.stringify(KIND_QUESTIONS) + Object.values(await import('../src/lib/articleHelper.ts')).filter((v) => typeof v === 'string').join(' ');
assert.ok(!all.includes('—'), 'em dash in article helper wording');

console.log('Article helper checks passed.');
