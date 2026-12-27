// Page Builder tests (npm run test:builder; also runs before every build).
// Luke's rule (12/26/2026): frameworks and layouts must work together and
// one must never break the other. This checks every framework against every
// layout and every top-of-page style, plus the publish checks.
import { readFileSync } from 'node:fs';
import { FRAMEWORKS, frameworkBlocks, recommendedFramework, carryOver, FRAMEWORK_BY_ID } from '../src/designs/frameworks.ts';
import { LAYOUTS, resolveStyles, topStylesFor, STYLE_OPTIONS } from '../src/designs/layouts.ts';
import { core, placeWords, sameMeaning, lookAlike, sharedResults } from '../supabase/functions/_shared/searchTargets.ts';
import { eyebrowWarning, TERM_NOTES } from '../src/designs/frameworkNotes.ts';
import { runPageChecks, canPublish, containsSearch, difficultyLabel, writeLabel } from '../src/lib/pageChecks.ts';
import { existsSync } from 'node:fs';
import { LAYOUT_EXAMPLES } from '../src/designs/layoutExamples.ts';

let failed = 0;
const ok = (cond, msg) => { if (!cond) { failed++; console.error(`FAIL ${msg}`); } };

// Every section kind a framework uses must be drawn by framework.astro.
const renderer = readFileSync(new URL('../src/designs/framework.astro', import.meta.url), 'utf8');
const drawn = new Set([...renderer.matchAll(/case '([a-z-]+)':/g)].map((m) => m[1]));
drawn.add('card'); // not drawn on its own page by design

for (const f of FRAMEWORKS) {
  const ids = f.sections.map((s) => s.id);
  ok(new Set(ids).size === ids.length, `${f.id}: section ids repeat`);
  const keys = frameworkBlocks(f).map((b) => b.key);
  ok(new Set(keys).size === keys.length, `${f.id}: block keys repeat (${keys.filter((k, i) => keys.indexOf(k) !== i).join(', ')})`);
  const drawnSections = f.sections.filter((s) => s.kind !== 'card');
  ok(drawnSections[0]?.kind === 'top', `${f.id}: the top of page must come first`);
  ok(drawnSections.at(-1)?.kind === 'request', `${f.id}: the request must come last`);
  ok(drawnSections.filter((s) => s.kind === 'top').length === 1, `${f.id}: exactly one top of page`);
  ok(drawnSections.filter((s) => s.kind === 'request').length === 1, `${f.id}: exactly one request`);
  if (f.pageKind !== 'profile') ok(f.sections.some((s) => s.kind === 'faq'), `${f.id}: needs questions (AI search)`);
  if (f.pageKind === 'profile') ok(f.sections.some((s) => s.kind === 'credentials'), `${f.id}: counselor pages always show credentials`);
  for (const s of f.sections) ok(drawn.has(s.kind), `${f.id}: section kind "${s.kind}" isn't drawn by framework.astro`);
  for (const b of frameworkBlocks(f)) ok(!/—/.test(JSON.stringify(b)), `${f.id}: em-dash in ${b.key}`);
  for (const t of [f.card.what, f.card.when, f.card.weak]) ok(!/—|StoryBrand/i.test(t), `${f.id}: card wording breaks a rule`);

  // Every layout, every top style, with and without every section tinted.
  for (const l of LAYOUTS) for (const top of topStylesFor(f.pageKind)) for (const tintAll of [false, true]) {
    const chosen = { top: { top } };
    if (tintAll) for (const s of drawnSections) chosen[s.id] = { ...(chosen[s.id] ?? {}), surface: 'tint' };
    const st = resolveStyles(l, f.pageKind, drawnSections, chosen);
    ok(drawnSections.every((s) => st[s.id]), `${f.id}/${l.id}/${top}: a section has no style`);
    for (let i = 1; i < drawnSections.length; i++) {
      const a = st[drawnSections[i - 1].id].surface, b = st[drawnSections[i].id].surface;
      ok(!(a === 'tint' && b === 'tint'), `${f.id}/${l.id}/${top}: two tinted sections in a row (${drawnSections[i - 1].id}, ${drawnSections[i].id})`);
    }
    ok(st.top.top === top, `${f.id}/${l.id}: top style ${top} not kept`);
  }
}

// Style options only for kinds that exist.
for (const k of Object.keys(STYLE_OPTIONS)) ok(drawn.has(k), `style options for unknown kind ${k}`);
ok(!topStylesFor('profile').includes('faces'), 'counselor pages never get the faces mosaic of other counselors');

// Recommendations.
ok(recommendedFramework('home').id === 'home-story', 'home recommends Story');
ok(recommendedFramework('service', 'problem').id === 'service-pas', 'problem pages recommend PAS');
ok(recommendedFramework('service', 'goal').id === 'service-bab', 'goal pages recommend Before, After, Bridge');
ok(recommendedFramework('service', 'approach').id === 'service-explain', 'approach pages recommend Explain, then invite');
ok(recommendedFramework('profile').id === 'profile-who', 'counselor pages recommend Who I help first');

// Switching keeps matching words and sets the rest aside.
const stored = new Map([['signs.items', []], ['agitate.body', 'x'], ['faq.heading', 'Q']]);
const sw = carryOver(FRAMEWORK_BY_ID['service-pas'], FRAMEWORK_BY_ID['service-bab'], stored);
ok(sw.kept.includes('faq.heading') && sw.setAside.includes('agitate.body'), 'switching PAS to BAB keeps shared words, sets the rest aside');

// Publish checks.
ok(containsSearch('Anxiety counseling in Louisville', 'anxiety counselor louisville ky'), 'search match ignores counselor/counseling and state codes');
ok(!containsSearch('Feel like yourself again', 'anxiety counseling louisville'), 'a slogan headline fails the search check');
ok(difficultyLabel(12) === 'Easy' && difficultyLabel(35) === 'Possible' && difficultyLabel(60) === 'Hard', 'difficulty labels');
const pas = FRAMEWORK_BY_ID['service-pas'];
const empty = runPageChecks({ pageKind: 'service', h1: 'Welcome', metaTitle: '', metaDescription: '', targetSearch: 'anxiety counseling louisville', framework: pas, blocks: new Map(), faqs: [] });
ok(!canPublish(empty), 'an empty page can\'t publish');
const blocks = new Map([
  ['hero.subhead', 'Anxiety counseling for adults in Louisville.'], ['signs.heading', 'Signs'], ['signs.items', [{ text: 'Worry' }]],
  ['agitate.heading', 'Cost'], ['agitate.body', 'It costs sleep.'], ['sections', [{ heading: 'How anxiety counseling helps', body: 'Anxiety counseling helps you.' }]],
  ['team.heading', 'Team'], ['expect.heading', 'Expect'], ['expect.body', 'A talk.'], ['cost.body', 'Private pay.'], ['request.heading', 'Request'], ['request.text', 'Write us.'],
]);
const good = runPageChecks({ pageKind: 'service', h1: 'Anxiety Counseling in Louisville', metaTitle: 'Anxiety Counseling in Louisville, KY | Sample Counseling', metaDescription: 'x', targetSearch: 'anxiety counseling louisville', framework: pas, blocks, faqs: [] });
ok(canPublish(good), `a complete page publishes (blocked by: ${good.filter((c) => !c.ok && c.level === 'block').map((c) => c.id).join(', ')})`);
const banned = runPageChecks({ pageKind: 'service', h1: 'Anxiety Counseling in Louisville', metaTitle: '', metaDescription: '', targetSearch: 'anxiety counseling louisville', framework: pas, blocks: new Map([...blocks, ['agitate.body', 'We guarantee results — fast.']]), faqs: [] });
ok(!canPublish(banned) && banned.find((c) => c.id === 'rules:words').message.includes('guarantee'), 'banned words block publishing');

// Search collisions (same rules as client-site-system/tools/check_search_targets.py).
const pagesT = [
  { id: '1', title: 'Louisville', slug: 'louisville-counseling', focus_keyword: 'counselor louisville ky' },
  { id: '2', title: 'EMDR', slug: 'emdr-therapy', focus_keyword: 'emdr therapy louisville' },
  { id: '3', title: 'Couples', slug: 'couples-counseling', focus_keyword: 'marriage counseling louisville' },
];
ok(sameMeaning('therapist louisville ky', pagesT).map((p) => p.id).join() === '1', 'therapist = counselor (Freedom\'s three-page problem)');
ok(sameMeaning('couples therapy louisville', pagesT).map((p) => p.id).join() === '3', 'couples = marriage');
ok(sameMeaning('emdr for first responders louisville', pagesT).length === 0, 'a narrower search is not the same search');
ok(lookAlike('emdr for first responders louisville', pagesT).map((p) => p.id).join() === '2', 'a narrower search is compared on Google');
ok(sharedResults(['a/', 'b', 'c', 'd', 'e'], ['a', 'b', 'c', 'd', 'x']) === 4, 'shared results ignore trailing slashes');
ok(core('Counselors near me in Kentucky').size === 1, 'near me and the state are dropped');
const lou = placeWords('Louisville', 'Louisville, KY');
const teen = [{ id: '4', title: 'Child & Teen', slug: 'child-teen-counseling', focus_keyword: 'child therapist louisville ky' }];
ok(sameMeaning('Teen Counseling', teen, lou).map((p) => p.id).join() === '4', "the practice's own city is dropped: 'teen counseling' = 'child therapist louisville ky'");
ok(sameMeaning('teen counseling lexington', teen, lou).length === 0, 'another city is still a different search');

if (failed) { console.error(`\n${failed} Page Builder check(s) failed.`); process.exit(1); }
// Small label above the headline: warns (never blocks) on repeats and length.
{
  const fail = (m) => { console.error('FAIL', m); process.exit(1); };
  if (!eyebrowWarning('EMDR therapy · Louisville, KY and online', 'EMDR Therapy in Louisville, KY').includes('repeats')) fail('eyebrow repeat not caught');
  if (eyebrowWarning('Ages 12 to 18 · In person and online', 'Teen Counseling in Louisville, KY')) fail('good eyebrow warned');
  if (eyebrowWarning('', 'Teen Counseling')) fail('empty eyebrow warned');
  if (!eyebrowWarning('In person at our Middletown office and online anywhere in Kentucky', 'Teen Counseling').includes('long')) fail('long eyebrow not caught');
  for (const t of ['H1 / page headline', 'Small label above the headline', 'Small label above the name']) if (!TERM_NOTES[t] || /\u2014/.test(TERM_NOTES[t])) fail(`note missing or has an em-dash: ${t}`);
}
// Framework cards, layout examples and the progress checklist (approved 12/27/2026).
{
  const fail = (m) => { console.error('FAIL', m); process.exit(1); };
  for (const f of FRAMEWORKS) {
    if (!f.card.what || !f.card.when || !f.card.weak) fail(`${f.id} card is missing a part`);
    if (f.card.what.split(/\s+/).length > 22) fail(`${f.id} card line is over about 20 words`);
  }
  for (const t of ['PAS', 'AIDA', 'Story']) if (!TERM_NOTES[t] || /\u2014/.test(TERM_NOTES[t])) fail(`card note missing or has an em-dash: ${t}`);
  for (const l of LAYOUTS) {
    const ex = LAYOUT_EXAMPLES[l.id];
    if (!ex || ex.pins.length < 5) fail(`layout ${l.id} has no example labels (run scripts/make-layout-examples.mjs)`);
    for (const f of [`${l.id}.webp`, `${l.id}-top.webp`]) if (!existsSync(`public/admin/layout-examples/${f}`)) fail(`missing example picture ${f}`);
    if (ex.pins.some((p, i) => i && p.y <= ex.pins[i - 1].y)) fail(`layout ${l.id} labels are out of order`);
  }
  if (writeLabel('The struggle') !== 'Write the struggle') fail('to-do wording');
  if (writeLabel('Request') !== 'Write the request section') fail('to-do wording for a one-word section');
  const sample = runPageChecks({ pageKind: 'service', h1: 'Anxiety counseling', metaTitle: '', metaDescription: '', targetSearch: 'anxiety counseling', framework: FRAMEWORK_BY_ID['service-pas'], blocks: new Map(), faqs: [] });
  if (sample.some((c) => c.level === 'block' && !c.label)) fail('every needed check has a to-do label');
  if (!sample.filter((c) => c.id.startsWith('section:')).every((c) => c.todo)) fail('empty sections show as a to-do, not red');
}
console.log(`Page Builder: ${FRAMEWORKS.length} frameworks x ${LAYOUTS.length} layouts x every top style passed.`);
