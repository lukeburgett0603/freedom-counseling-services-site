// Fails the build if marketing jargon comes back into the admin's on-screen
// text (phase 5 plain-words pass, 2026-12-08; plan: Counselor Marking Co./
// next-marketing-step/phase-5-usability-plan.md, step 2). Run: npm run check:words
//
// Reads the admin's source with comments removed and looks for the phrases
// below. Code names (lead_magnet_id, focus_keyword, storybrandProblem) never
// match: every pattern needs the words as a person would read them.
// A trade term is fine in parentheses after the plain words, once:
// "Google snippet (meta description)".
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILES = [
  ...walk(join(ROOT, 'src/pages/admin')),
  join(ROOT, 'src/layouts/AdminLayout.astro'),
  join(ROOT, 'src/components/LockedField.astro'),
  join(ROOT, 'src/components/SuggestEdit.astro'),
  join(ROOT, 'src/lib/dataExport.ts'),
  join(ROOT, 'src/lib/pageBlocksEditor.ts'),
  join(ROOT, 'src/lib/pageWordHistory.ts'),
  // Step titles and how-tos shown on Today, the Marketing plan and the
  // Monday email.
  join(ROOT, 'supabase/functions/_shared/marketingSteps.ts'),
  join(ROOT, 'src/components/PageBlocksEditor.astro'),
  // Page Builder (12/26/2026): real terms are allowed there with an ⓘ note
  // (TERM_NOTES), but the rest of the rules still apply.
  join(ROOT, 'src/lib/pageBuilderEditor.ts'),
  join(ROOT, 'src/lib/pageGuideEditor.ts'),
  join(ROOT, 'src/lib/pageWork.ts'),
  join(ROOT, 'src/lib/monthWork.ts'),
  join(ROOT, 'src/lib/searchRankings.ts'),
  join(ROOT, 'src/lib/searchRankingsView.ts'),
  join(ROOT, 'src/lib/pageChecks.ts'),
  join(ROOT, 'src/designs/frameworks.ts'),
  join(ROOT, 'src/designs/frameworkNotes.ts'),
  join(ROOT, 'src/designs/layouts.ts'),
  // Labels and hints on the "Words on the page" boxes (Your website).
  ...readdirSync(join(ROOT, 'src/designs')).filter((n) => n.endsWith('.blocks.ts')).map((n) => join(ROOT, 'src/designs', n)),
];

// [pattern, plain words to use instead]
const BANNED = [
  [/\bStoryBrand\b|\bBrandScript\b/, 'never name StoryBrand; say "story sections"'],
  [/\b[Ll]ead magnets?\b/, '"free guide"'],
  [/(?<!\()\b[Ff]ocus keyword\b/, '"main search this page is for"'],
  [/(?<!\()\b[Mm]eta description\b/, '"Google snippet (meta description)"'],
  [/SEO strategist/, '"Therapy Marketing Co."'],
  [/\(H1\)|\bpage H1\b|\bthe H1\b/, '"page headline"'],
  [/\bhero text\b|\bpage copy\b|\bhero subhead/i, '"the words on your pages" / "line under the headline"'],
  [/\bagency-managed\b/, '"Therapy Marketing Co. looks after this"'],
  [/\bschema markup\b/i, '"the information this page gives Google"'],
  [/\b(?:[Aa]dd|[Nn]ew|this|a) leads?\b/, '"inquiry"'],
  [/\b[Ll]ead notification/, '"inquiry notification"'],
  [/\bon-page SEO\b/, 'say what it does for Google'],
  [/[Cc]ompetitor (?:opportunities|data|keyword)/, '"other practices nearby"'],
  // Em-dashes in writing (phase 5 step 5, 2026-12-09). A dash standing
  // alone as an empty value ('—', >—<) is allowed: it's a blank number box,
  // not a sentence.
  [/—|&mdash;|\\u2014/, 'a period, comma, colon or parentheses (no em-dashes)', (line) => line.replace(/(['"`>])—(['"`<])/g, '$1$2')],
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(astro|ts)$/.test(name) ? [p] : [];
  });
}

function stripComments(src) {
  return src
    .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '))
    // A block comment starts at a line start or after a space or bracket,
    // so accept="image/*" isn't read as one (it hid most of Your website
    // from this check until 2026-12-09).
    .replace(/(^|[\s;{}(),])\/\*[\s\S]*?\*\//gm, (m, lead) => lead + m.slice(lead.length).replace(/[^\n]/g, ' '))
    .replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1');
}

let problems = 0;
for (const file of FILES) {
  const lines = stripComments(readFileSync(file, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    for (const [re, instead, clean] of BANNED) {
      const m = (clean ? clean(line) : line).match(re);
      if (m) {
        problems++;
        console.error(`${file.replace(ROOT, '')}:${i + 1}  "${m[0]}"  use ${instead}`);
      }
    }
  });
}

// Text boxes share one hover and focus style, at the end of admin.css. A
// screen's own rule once turned the outline white, so the box vanished when
// you pointed at it (Luke, 12/28/2026).
let boxRules = 0;
const boxNames = new Set();
for (const file of FILES) {
  for (const [, attrs] of readFileSync(file, 'utf8').matchAll(/<(?:input|textarea|select)\b([^>]*)>/g)) {
    if (/type="(checkbox|radio|file|submit|button|range|color|hidden)"/.test(attrs)) continue;
    for (const c of (attrs.match(/class="([^"$]*)/)?.[1] ?? '').split(/\s+/)) if (/^[\w-]+$/.test(c)) boxNames.add(c);
  }
}
for (const file of [...FILES, join(ROOT, 'src/styles/admin.css')]) {
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (line.startsWith(':is(.a-view, .a-auth)')) return;
    if (/(?:\b(?:input|textarea|select)\b|-input\b)[^\s,{():]*:(?:hover|focus)(?![\w-])/.test(line) || [...line.matchAll(/\.([\w-]+):(?:hover|focus)(?![\w-])/g)].some((m) => boxNames.has(m[1]))) {
      boxRules++;
      console.error(`${file.replace(ROOT, '')}:${i + 1}  text box :hover or :focus rule. Use the shared one at the end of admin.css.`);
    }
  });
}
if (boxRules) process.exit(1);
if (problems) {
  console.error(`\n${problems} jargon phrase(s) on admin screens. Use plain words (see the plan, step 2).`);
  process.exit(1);
}
console.log(`Admin words check: ${FILES.length} files, no jargon found.`);
