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
import { fitFramework, fromOriginal, guessServiceGroup, frameworksFor, pageKindOf } from '../src/designs/frameworks.ts';
import { SECTION_NOTES, GFE, CRISIS } from '../src/designs/frameworkNotes.ts';
import { canMeetOnline, closestCopy, counselorsFor, formatSentence, pageSentences } from '../src/lib/places.ts';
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
  // Contact: the form is the top of the page, and the crisis line closes it.
  const contact = f.pageKind === 'contact';
  ok(drawnSections.at(-1)?.kind === (contact ? 'crisis' : 'request'), `${f.id}: the request must come last (the crisis line on Contact)`);
  ok(drawnSections.filter((s) => s.kind === 'top').length === 1, `${f.id}: exactly one top of page`);
  ok(drawnSections.filter((s) => s.kind === 'request').length === (contact ? 0 : 1), `${f.id}: exactly one request`);
  if (f.pageKind !== 'profile' && !contact) ok(f.sections.some((s) => s.kind === 'faq'), `${f.id}: needs questions (AI search)`);
  if (f.pageKind === 'profile') ok(f.sections.some((s) => s.kind === 'credentials'), `${f.id}: counselor pages always show credentials`);
  for (const s of f.sections) ok(drawn.has(s.kind), `${f.id}: section kind "${s.kind}" isn't drawn by framework.astro`);
  for (const b of frameworkBlocks(f)) ok(!/—/.test(JSON.stringify(b)), `${f.id}: em-dash in ${b.key}`);
  for (const t of [f.card.what, f.card.when, f.card.weak, f.builtText ?? '']) ok(!/—|StoryBrand/i.test(t), `${f.id}: card wording breaks a rule`);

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

// ---- The other page kinds (approved 12/28/2026)
for (const f of FRAMEWORKS) for (const s of f.sections) if (!['top', 'card'].includes(s.id) || s.id === 'card') ok(!!SECTION_NOTES[f.id]?.[s.id], `${f.id}/${s.id}: no note`);
ok(pageKindOf('Other', 'fees') === 'fees' && pageKindOf('Other', 'privacy-policy') === null, 'fees is found by its address; legal pages have no framework');
ok(frameworksFor('about').length === 2 && frameworksFor('services').length === 2, 'two frameworks for About and Services');
const loc = FRAMEWORK_BY_ID['location-fit'], couns = FRAMEWORK_BY_ID['counselors-choose'];
const idsOf = (f, facts) => fitFramework(f, facts).sections.map((s) => s.id);
ok(idsOf(loc, { reason: 'office' }).includes('office') && !idsOf(loc, { reason: 'office' }).includes('format'), 'an office shows Finding us only');
ok(idsOf(loc, { reason: 'drive' }).includes('format') && !idsOf(loc, { reason: 'drive' }).includes('office'), 'no office shows In person or online only');
ok(idsOf(couns, { counselors: 5 }).indexOf('team') < idsOf(couns, { counselors: 5 }).indexOf('choose'), 'up to 5 counselors: cards first');
ok(idsOf(couns, { counselors: 6 }).indexOf('choose') < idsOf(couns, { counselors: 6 }).indexOf('team'), '6 or more: help choosing first');
ok(guessServiceGroup('facing', { title: 'EMDR Therapy' }) === 'approach' && guessServiceGroup('facing', { title: 'Grief Counseling' }) === 'facing', 'services grouped by approach or struggle');
ok(guessServiceGroup('who', { title: 'Internal Family Systems (IFS) Therapy' }) === 'individuals' && guessServiceGroup('who', { title: 'Family Counseling' }) === 'families' && guessServiceGroup('who', { title: 'Child and Teen Counseling' }) === 'youth', 'services grouped by person');
// Licensing: never offer online where nobody is licensed.
// One counselor licensed in a second state turns online on for that state.
for (const typed of ['Kentucky, Indiana', 'KY and IN', 'Kentucky & Indiana', 'KY/IN']) {
  const team = [{ license_state: typed, telehealth_available: true, in_person: true }, { license_state: 'Kentucky', telehealth_available: true, in_person: true }];
  ok(formatSentence('Indiana', team, 'Louisville') === 'Meet with us in person in Louisville, or online from anywhere in Indiana.', `"${typed}" allows online in Indiana`);
  ok(formatSentence('Ohio', team, 'Louisville').includes("can't meet online"), `"${typed}" does not allow online in Ohio`);
}
const ky = [{ license_state: 'KY', telehealth_available: true, in_person: true }, { license_state: 'Kentucky', telehealth_available: false, in_person: true }];
ok(canMeetOnline('Kentucky', ky).length === 1 && canMeetOnline('Indiana', ky).length === 0, 'online follows license states and telehealth');
ok(formatSentence('Indiana', ky, 'Louisville') === "Clients from Indiana meet with us in person at our Louisville office. Our counselors are licensed in Kentucky, so we can't meet online with someone who is in Indiana.", 'not licensed there: the approved sentence');
ok(formatSentence('Kentucky', ky, 'Louisville') === 'Meet with us in person in Louisville, or online from anywhere in Kentucky.', 'licensed there: the approved sentence');
ok(formatSentence('Kentucky', [{ telehealth_available: true }], 'Louisville') === '', 'no license states entered: says nothing');
ok(formatSentence('Indiana', [{ license_state: 'KY', telehealth_available: true, in_person: false }], null) === '', 'no office and no license: says nothing');
ok(counselorsFor({ reason: 'online', state: 'Indiana' }, ky).length === 0 && counselorsFor({ reason: 'drive', state: 'Indiana' }, ky).length === 2, 'a location page lists only counselors who can see people there');
// The copy check.
const orig = new Map([['answer.body', 'We help adults and couples in Louisville. Most people come to us after months of trying to handle it alone. Our counselors see people before and after work.'], ['local.body', 'Our office sits just off the highway near the old mill. Parking is free and right by the front door. Many clients stop in on the drive home.'], ['faith.body', 'Faith is part of the work only when you want it to be here.']]);
const swapped = new Map([...orig].map(([k, v]) => [k, v.replaceAll('Louisville', 'Lexington')]));
const theirs = [{ title: 'Louisville', sentences: pageSentences(orig) }];
ok(closestCopy(pageSentences(swapped), theirs, ['Louisville', 'Lexington']).tooClose, 'a city-swapped page is caught');
const own = new Map([['answer.body', 'Lexington clients usually meet with us online. We work with college students and new parents.'], ['local.body', 'Classes and night shifts make weekday visits hard. Evening sessions open up on Tuesdays. Parking is free and right by the front door.']]);
ok(!closestCopy(pageSentences(own), theirs, ['Louisville', 'Lexington']).tooClose, 'a page with its own words passes, even with one shared line');
const base = { h1: 'Counseling in Lexington', metaTitle: '', metaDescription: '', targetSearch: 'counseling lexington', faqs: [] };
const lc = runPageChecks({ ...base, pageKind: 'location', framework: fitFramework(loc, { reason: 'online' }), blocks: swapped, facts: { reason: 'online', place: 'Lexington' }, copy: closestCopy(pageSentences(swapped), theirs, ['Louisville', 'Lexington']) });
ok(lc.find((c) => c.id === 'location:copy').level === 'block' && !lc.find((c) => c.id === 'location:copy').ok, 'the copy check stops publishing');
ok(!runPageChecks({ ...base, pageKind: 'location', framework: loc, blocks: own, facts: { place: 'Lexington' } }).find((c) => c.id === 'location:reason').ok, 'a location page needs a real reason');
ok(!runPageChecks({ ...base, pageKind: 'fees', framework: FRAMEWORK_BY_ID['fees-clear'], blocks: new Map(), facts: { hasRates: false } }).find((c) => c.id === 'fees:rates').ok, 'fees need rates');
ok(!runPageChecks({ ...base, pageKind: 'contact', framework: FRAMEWORK_BY_ID['contact-reach'], blocks: new Map() }).some((c) => ['search:h1', 'search:title', 'search:snippet'].includes(c.id)), 'Contact has no target search checks');
ok(!canPublish(runPageChecks({ ...base, pageKind: 'about', framework: FRAMEWORK_BY_ID['about-why'], blocks: new Map(), sameSearch: { title: 'Home' } }).filter((c) => c.id === 'search:one-page')), 'two pages on one search stops a new page');
ok(/Good Faith Estimate/.test(GFE.body) && /988/.test(CRISIS.body), 'the notice and the crisis line are there');
// Words from an original design keep a home.
const fees = fromOriginal('fees', new Map([['more', [{ heading: 'Looking for a lower cost?', body: 'Ask us.' }, { heading: 'How insurance works', body: 'A superbill.' }, { heading: 'Paying', body: 'By card.' }, { heading: 'Parking', body: 'Free.' }]]]), FRAMEWORK_BY_ID['fees-clear']);
ok(fees.blocks.get('insurance.body') === 'A superbill.' && fees.blocks.get('paying.body') === 'By card.' && fees.left.join() === 'Parking', 'fees words move over, and the rest is named');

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
    if (f.builtText) { if (FRAMEWORKS.filter((g) => g.pageKind === f.pageKind).length !== 1) fail(`${f.id} has builtText but its kind has a choice`); continue; }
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
// Every section has a note, every field says what to put in it, and nothing
// with a fixed set of answers is typed (Luke, 12/28/2026). Read as text
// because the block files import without extensions.
{
  const read = (f) => readFileSync(new URL(`../src/designs/${f}`, import.meta.url), 'utf8');
  const guides = await import('../src/designs/sectionGuides.ts');
  const { FIELD_HELP } = await import('../src/designs/fieldHelp.ts');
  const { ICON_CHOICES, optionsHtml } = await import('../src/designs/fieldChoices.ts');
  for (const design of ['home', 'service', 'page', 'profile', 'contact', 'articles', 'ai-info']) {
    const src = read(`${design}.blocks.ts`);
    const defs = [...src.matchAll(/section: '((?:[^'\\]|\\.)+)',\s*key: '([\w.]+)'|^\s*(?:text|rich|items)\('([^']+)', '([\w.]+)'/gm)].map((m) => ({ section: m[1] ?? m[3], key: m[2] ?? m[4], at: m.index }));
    ok(defs.length > 0, `${design}: fields found`);
    defs.forEach((d, n) => {
      const own = src.slice(d.at, defs[n + 1]?.at ?? src.length);
      ok(guides.SECTION_GUIDES[design]?.[d.section], `${design}: the "${d.section}" section has a note`);
      ok(design === 'ai-info' || /help: /.test(own) || FIELD_HELP[`${design}:${d.key}`] || FIELD_HELP[d.key], `${design}: ${d.key} says what to put in it`);
    });
    ok(!/Phosphor|or blank'|e\.g\. [a-z]+-[a-z]+|its address/.test(src), `${design}: no field asks someone to type a code`);
    ok(!/key: '(icon|slug|href)'(?![^}]*from: )/.test(src), `${design}: icons, counselors and links are pickers`);
  }
  for (const i of ICON_CHOICES) ok(existsSync(new URL(`../node_modules/@phosphor-icons/core/assets/regular/${i.value}.svg`, import.meta.url)), `icon ${i.value} exists`);
  const pages = [{ title: 'Fees', slug: 'fees', page_type: 'Other', status: 'content-complete' }, { title: 'Sam Lee', slug: 'sam-lee', page_type: 'Counselor Profile', status: 'archived' }];
  ok(optionsHtml('pages', '/fees/', 'Choose', pages).includes('value="/fees/" selected'), 'a saved link keeps its exact value');
  ok(/value="sam-lee" selected>Sam Lee \(not on your site now\)/.test(optionsHtml('counselors', 'sam-lee', 'Choose', pages)), 'a counselor who left stays until someone changes it');
  ok(optionsHtml('pages', 'https://example.org', 'Choose', pages).includes('value="https://example.org" selected'), 'an outside link is kept');
}
console.log(`Page Builder: ${FRAMEWORKS.length} frameworks x ${LAYOUTS.length} layouts x every top style passed.`);
