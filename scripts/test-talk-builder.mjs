// Talk Builder phase 1 (plan and outline). npm run test:talks
import assert from 'node:assert/strict';
import {
  TALK_STRUCTURES, sectionsFromStructure, rescaleSections, buildOpening, buildClosing, timeCheck,
  chosenTakeaways, takeawayWarning, allocateMinutes, vagueObjectiveVerb, vagueObjectiveMessage, referencesFrom, handoutFromTalk, minutesFor,
} from '../src/lib/talkBuilder.ts';
import { stripCitations, NEEDS_SOURCE } from '../supabase/functions/_shared/talkRules.ts';

// Every structure's shares add up to 100 (Start blank: just 20) and starts
// with an opening and has one closing.
for (const s of TALK_STRUCTURES) {
  const total = s.sections.reduce((n, x) => n + x.share, 0);
  assert.equal(total, s.key === 'blank' ? 20 : 100, s.key);
  assert.equal(s.sections[0].kind, 'opening', s.key);
  assert.equal(s.sections.filter((x) => x.kind === 'closing').length, 1, s.key);
}
assert.ok(TALK_STRUCTURES.find((s) => s.key === 'answer-first'));
assert.ok(!JSON.stringify(TALK_STRUCTURES).includes('Minto'));

const words = { counselorName: 'Dana Ellis', practice: 'Sample Counseling Group', host: 'Lincoln Middle School', title: 'Anxiety in the classroom: for teachers',
  answers: { believe: 'Seeing more anxious kids than five years ago', remember: 'Calm is taught, not told', monday: 'One two-minute breathing break after lunch' } };

// Minutes scale to the length: 45 minutes of "What's happening and what helps".
const s45 = sectionsFromStructure('what-helps', 45, words);
assert.deepEqual(s45.map((s) => s.minutes), [5, 9, 9, 14, 4, 4]);
assert.equal(timeCheck(s45, 45).state, 'fits');
assert.equal(minutesFor(5, 20), 1);
// A fresh outline always adds up to the length exactly (rounding each
// section alone made Answer first run 31 of 30).
for (const st of TALK_STRUCTURES.filter((x) => x.key !== 'blank'))
  for (const len of [20, 30, 45, 60, 90, 37]) assert.equal(sectionsFromStructure(st.key, len, words).reduce((n, x) => n + x.minutes, 0), len, `${st.key} ${len}`);
assert.equal(sectionsFromStructure('blank', 30, words).reduce((n, x) => n + x.minutes, 0), 6);
assert.deepEqual(allocateMinutes([10, 5, 20, 20, 20, 5, 10, 10], 30), [3, 2, 6, 6, 6, 1, 3, 3]);

// Opening and closing come from the Plan.
assert.equal(s45[0].points, "Hi, I'm Dana Ellis, a counselor at Sample Counseling Group. Lincoln Middle School asked me to talk with you about anxiety in the classroom. [Start from what they already believe or do: Seeing more anxious kids than five years ago.]");
assert.equal(s45[5].points, "If you remember one thing today, let it be this: Calm is taught, not told. This week, try one two-minute breathing break after lunch. Thank you for having me. I'm happy to take questions.");
assert.equal(buildOpening({}), "Hi, I'm [your name], a counselor at [your practice]. I'm here to talk with you about [your topic].");
assert.equal(buildClosing({ answers: {} }), "Thank you for having me. I'm happy to take questions.");
// The made-up example section is marked.
assert.equal(sectionsFromStructure('made-up-example', 30, words)[1].kind, 'example');

// Time checks.
const one = (minutes) => [{ id: 'a', kind: 'body', title: 'x', minutes, points: '', one_line: '', sources: '', takeaway: false }];
assert.equal(timeCheck(one(33), 30).message, 'This runs 3 minutes over your 30-minute slot. Trim a section or shorten a talking point.');
assert.equal(timeCheck(one(31), 30).message, 'This runs 1 minute over your 30-minute slot. Trim a section or shorten a talking point.');
assert.equal(timeCheck(one(24), 30).message, 'You have 6 minutes to spare. Add to a section or leave more time for questions.');
assert.equal(timeCheck(one(25), 30).state, 'fits');

// Make another version at a new length.
assert.deepEqual(rescaleSections(s45, 45, 30).map((s) => s.minutes), [3, 6, 6, 9, 3, 3]);
assert.notEqual(rescaleSections(s45, 45, 30)[0], s45[0]);

// Takeaways: only checked sections with a one-liner; warn past three.
const tk = s45.map((s, i) => ({ ...s, one_line: i < 5 ? `Line ${i}` : '', takeaway: i < 4 }));
assert.deepEqual(chosenTakeaways(tk), ['Line 0', 'Line 1', 'Line 2', 'Line 3']);
assert.equal(takeawayWarning(tk), 'Three is easier to remember than four. Pick your best three.');
assert.equal(takeawayWarning(tk.map((s, i) => ({ ...s, takeaway: i < 3 }))), null);

// Learning objectives.
assert.equal(vagueObjectiveVerb('Understand why kids shut down'), 'understand');
assert.equal(vagueObjectiveVerb('to know three signs'), 'know');
assert.equal(vagueObjectiveVerb('name three signs of anxiety in a student'), null);
assert.equal(vagueObjectiveVerb('knowledgeably explain'), null);
assert.equal(vagueObjectiveMessage('understand'), '"Understand" is hard to see or measure. Try a verb you could watch someone do: name, describe, explain, list, use, practice.');

// References and the handout.
const withSources = s45.map((s, i) => ({ ...s, sources: i === 1 ? 'Smith, 2021, Anxiety in the classroom.\n' : i === 2 ? 'smith, 2021, anxiety in the classroom.\nLee, 2019, Calm kids.' : '' }));
assert.deepEqual(referencesFrom(withSources), ['Smith, 2021, Anxiety in the classroom.', 'Lee, 2019, Calm kids.']);
const h = handoutFromTalk({ title: 'Anxiety in the classroom', presenter_name: 'Dana Ellis', presenter_credentials: 'LPC', practice: 'Sample Counseling Group', sections: tk, answers: words.answers });
assert.equal(h.byline, 'Dana Ellis, LPC · Sample Counseling Group');
assert.equal(h.try_this, 'One two-minute breathing break after lunch');

// Writing help never passes a citation through.
assert.equal(stripCitations('Anxiety in kids is rising (Smith, 2021).'), `Anxiety in kids is rising ${NEEDS_SOURCE}.`);
assert.equal(stripCitations('Sleep matters (Walker & Lee, 2019; Smith et al., 2020a).'), `Sleep matters ${NEEDS_SOURCE}.`);
assert.equal(stripCitations('Breathing helps (Jones, n.d.) and so does sleep (Park, 2018).'), `Breathing helps ${NEEDS_SOURCE} and so does sleep ${NEEDS_SOURCE}.`);
assert.equal(stripCitations('Try it (for two minutes) after lunch.'), 'Try it (for two minutes) after lunch.');

console.log('Talk Builder tests passed.');
