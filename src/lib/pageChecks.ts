// Page Builder publish checks (approved wording: knowledge base
// page-builder/copy/01-frameworks-and-notes.md, section G). Pure functions,
// shared by the admin (the live checklist and the Publish gate) and the
// build (scripts/check-page-builder.mjs prints the same results as
// warnings), so a page can never pass in one place and fail in the other.
//
// "block" checks stop Publish; "warn" checks are shown with a Fix it button
// but don't stop it (search and AI search best practices that sometimes
// read badly when forced).

import type { BlockDef, BlockValues } from './blocks';
import type { Framework } from '../designs/frameworks';

export type CheckLevel = 'block' | 'warn';

export interface PageCheck {
  id: string;
  ok: boolean;
  level: CheckLevel;
  /** The approved message, filled in. Empty when ok. */
  message: string;
  /** The step, worded as an action, for the progress checklist (block checks). */
  label?: string;
  /** Set when the only problem is that it isn't written yet: shown as a gray
   * "to do", not red, until someone presses Publish. */
  todo?: boolean;
  /** Where Fix it jumps to: a section id, or a page field. */
  fix?: { section?: string; field?: 'h1' | 'meta_title' | 'meta_description' | 'faqs' };
}

export interface CheckInput {
  pageKind: 'home' | 'service' | 'profile';
  h1: string;
  metaTitle: string;
  metaDescription: string;
  targetSearch: string;
  framework: Framework;
  blocks: BlockValues;
  faqs: { question: string; answer: string }[];
  /** Related searches from Mangools (the page's target check), if any. */
  related?: string[];
  /** Sections the owner switched on (optional sections). */
  enabledOptional?: string[];
}

export const WORD_TARGETS = { service: 700, home: 500, profile: 400 } as const;
export const TITLE_RANGE = [50, 60] as const;
export const SNIPPET_RANGE = [140, 160] as const;

// Words that can't appear on a practice's public pages, with the reason
// shown to the owner. Counseling ethics and the platform's copy rules.
export const BANNED_WORDS: { pattern: RegExp; word: string; reason: string }[] = [
  { pattern: /\bguarantee[sd]?\b/i, word: 'guarantee', reason: 'Counseling ethics rule out promising results.' },
  { pattern: /\bcure[sd]?\b/i, word: 'cure', reason: 'Counseling ethics rule out promising results.' },
  { pattern: /\btestimonials?\b/i, word: 'testimonial', reason: 'Counseling ethics rule out client testimonials.' },
  { pattern: /\b(5|five)[- ]star\b/i, word: 'five-star', reason: 'Ratings and review counts come from clients, which counseling ethics rule out on your site.' },
  { pattern: /\bbest (therapist|counselor|counseling)\b/i, word: 'best therapist', reason: 'Claims of being the best can\'t be backed up and read as a sales pitch.' },
  { pattern: new RegExp(String.fromCharCode(8212)), word: 'long dashes', reason: 'Use a period or a comma instead. Long dashes read as machine-written.' },
];

const STOP = new Set(['a', 'an', 'and', 'the', 'for', 'of', 'in', 'near', 'me', 'my', 'to', 'with', 'on', 'at', 'ky', 'in', 'or']);

/** The words of a search that matter (no "near me", stop words, state codes). */
export function searchWords(search: string): string[] {
  return search.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w));
}

// "counseling" matches "counselor", "therapist" matches "therapy": compare
// the first five letters, which is enough for the words practices use.
const stem = (w: string) => w.slice(0, 5);
export function containsSearch(text: string, search: string): boolean {
  const have = new Set(searchWords(text).map(stem));
  const want = searchWords(search);
  return want.length > 0 && want.every((w) => have.has(stem(w)));
}

function textOf(v: unknown): string {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((i) => (i && typeof i === 'object' ? Object.values(i as Record<string, string>).filter((x) => typeof x === 'string' && !/^(\/|https?:)/.test(x)).join(' ') : '')).join(' ');
  return '';
}

export function wordCount(text: string): number {
  return (text.match(/[A-Za-z0-9'’]+/g) ?? []).length;
}

/** Every visible word on the page, for the word count and banned-word check. */
export function pageText(input: Pick<CheckInput, 'h1' | 'framework' | 'blocks' | 'faqs'>): string {
  const keys = input.framework.sections.filter((s) => s.kind !== 'card').flatMap((s) => s.blocks.filter((b) => b.kind !== 'image').map((b) => b.key));
  return [input.h1, ...keys.map((k) => textOf(input.blocks.get(k))), ...input.faqs.flatMap((q) => [q.question, q.answer])].join('\n');
}

function sectionHasWords(defs: BlockDef[], blocks: BlockValues): boolean {
  return defs.some((d) => d.kind !== 'image' && textOf(blocks.get(d.key)).trim().length > 0);
}

/** H2s on the page: section headings plus "How we help"-style list headings. */
function headings(input: CheckInput): string[] {
  const out: string[] = [];
  for (const [k, v] of input.blocks) {
    if (k.endsWith('.heading') && typeof v === 'string') out.push(v);
    if (k === 'sections' && Array.isArray(v)) for (const i of v as Record<string, string>[]) if (i.heading) out.push(i.heading);
  }
  return out.filter(Boolean);
}

/** The first paragraph a visitor reads after the headline. */
function firstAnswer(input: CheckInput): string {
  const sub = textOf(input.blocks.get('hero.subhead'));
  const firstProse = input.framework.sections.find((s) => s.kind === 'prose' && s.id !== 'top' || s.kind === 'prose-list');
  let body = '';
  if (firstProse?.kind === 'prose-list') body = ((input.blocks.get('sections') as Record<string, string>[] | undefined)?.[0]?.body) ?? '';
  else if (firstProse) body = textOf(input.blocks.get(firstProse.blocks.find((b) => b.key.endsWith('.body'))?.key ?? ''));
  return `${sub} ${body.split(/\n\s*\n/)[0] ?? ''}`;
}

export function runPageChecks(input: CheckInput): PageCheck[] {
  const checks: PageCheck[] = [];
  const add = (c: PageCheck) => checks.push(c);
  const target = input.targetSearch.trim();

  // Required sections have words.
  for (const s of input.framework.sections) {
    const on = !s.optional || (input.enabledOptional ?? []).includes(s.id);
    if (!s.required || !on || ['team', 'faq', 'related', 'credentials', 'card', 'top'].includes(s.kind)) continue;
    const ok = sectionHasWords(s.blocks, input.blocks);
    add({ id: `section:${s.id}`, ok, level: 'block', label: writeLabel(s.name), todo: true, message: ok ? '' : `${s.name} is empty. This framework needs it to work.`, fix: { section: s.id } });
  }

  // Top of page.
  const subOk = textOf(input.blocks.get('hero.subhead')).trim().length > 0;
  add({ id: 'top:subhead', ok: subOk, level: 'block', label: 'Write the top of the page', todo: true, message: subOk ? '' : 'Top of page is empty. This framework needs it to work.', fix: { section: 'top' } });

  if (target) {
    const inH1 = containsSearch(input.h1, target);
    add({ id: 'search:h1', ok: inH1, level: 'block', label: 'Put your target search in the headline', message: inH1 ? '' : 'Your target search isn\'t in the headline. Google uses the headline to understand what the page is about.', fix: { field: 'h1' } });
    const inSnippet = containsSearch(input.metaDescription, target);
    add({ id: 'search:snippet', ok: inSnippet, level: 'warn', message: inSnippet ? '' : 'Your target search isn\'t in the Google snippet. Google bolds the words people searched, which helps them click.', fix: { field: 'meta_description' } });
    const inTitle = containsSearch(input.metaTitle, target);
    add({ id: 'search:title', ok: inTitle, level: 'warn', message: inTitle ? '' : 'Your target search isn\'t in the Google title. It\'s the strongest place to tell Google what the page is about.', fix: { field: 'meta_title' } });
    const answer = firstAnswer(input);
    const topic = searchWords(target)[0] ?? '';
    const answers = !!topic && searchWords(answer).map(stem).includes(stem(topic));
    add({ id: 'ai:answer-first', ok: answers, level: 'warn', message: answers ? '' : 'The first paragraph doesn\'t answer the page\'s main question. AI assistants quote the first clear answer they find.', fix: { section: input.framework.sections[1]?.id ?? 'top' } });
  }

  const tl = input.metaTitle.trim().length;
  const tlOk = tl >= TITLE_RANGE[0] && tl <= TITLE_RANGE[1];
  add({ id: 'search:title-length', ok: tlOk, level: 'warn', message: tlOk ? '' : `Your Google title is ${tl} characters. Keep it between 50 and 60 so it isn't cut off in results.`, fix: { field: 'meta_title' } });
  const dl = input.metaDescription.trim().length;
  const dlOk = dl >= SNIPPET_RANGE[0] && dl <= SNIPPET_RANGE[1];
  add({ id: 'search:snippet-length', ok: dlOk, level: 'warn', message: dlOk ? '' : `Your Google snippet is ${dl} characters. Aim for 140 to 160.`, fix: { field: 'meta_description' } });

  const text = pageText(input);
  const words = wordCount(text);
  const need = WORD_TARGETS[input.pageKind];
  const label = input.pageKind === 'service' ? 'Service pages' : input.pageKind === 'home' ? 'Homepages' : 'Counselor pages';
  const wOk = words >= need;
  add({ id: 'search:words', ok: wOk, level: 'warn', message: wOk ? '' : `This page has ${words} words. ${label} need about ${need} to cover the topic well for visitors and Google.` });

  const related = (input.related ?? []).filter((r) => r.toLowerCase() !== target.toLowerCase());
  if (related.length) {
    const hs = headings(input);
    const used = related.some((r) => hs.some((h) => containsSearch(h, r)));
    add({ id: 'search:related-h2', ok: used, level: 'warn', message: used ? '' : `No section heading uses a related search. Try one of these: ${related.slice(0, 3).join(', ')}.` });
  }

  const faqOk = input.faqs.filter((q) => q.question && q.answer).length >= 3;
  add({ id: 'ai:faqs', ok: faqOk, level: 'warn', message: faqOk ? '' : 'Add at least 3 questions. AI assistants and Google answer people\'s questions from them.', fix: { field: 'faqs' } });

  // Photos need descriptions.
  let noAlt = 0;
  for (const s of input.framework.sections) for (const b of s.blocks) {
    if (b.kind !== 'image') continue;
    const img = input.blocks.get(b.key) as { url?: string; alt?: string } | null | undefined;
    if (img?.url && !img.alt?.trim()) noAlt++;
  }
  add({ id: 'speed:alt', ok: noAlt === 0, level: 'block', label: 'Describe every photo (alt text)', message: noAlt === 0 ? '' : `${noAlt} ${noAlt === 1 ? 'photo has' : 'photos have'} no description (alt text).`, fix: { section: 'top' } });

  // Banned words.
  const found = BANNED_WORDS.filter((b) => b.pattern.test(text));
  add({
    id: 'rules:words',
    ok: found.length === 0,
    level: 'block',
    label: 'Only words counseling ethics allow',
    message: found.length === 0 ? '' : `These words aren't allowed on practice pages: ${found.map((f) => f.word).join(', ')}. ${[...new Set(found.map((f) => f.reason))].join(' ')}`,
  });

  return checks;
}

/** "The struggle" -> "Write the struggle"; "Request" -> "Write the request section". */
export function writeLabel(name: string): string {
  const lc = name.charAt(0).toLowerCase() + name.slice(1);
  return /^(the|what|how|who|why|when|where|your|our)\b/i.test(name) ? `Write ${lc}` : `Write the ${lc} section`;
}

export function canPublish(checks: PageCheck[]): boolean {
  return checks.every((c) => c.ok || c.level !== 'block');
}

/** Difficulty labels for a search (new-page step 2). */
export function difficultyLabel(kd: number | null | undefined): string {
  if (kd === null || kd === undefined) return 'Unknown';
  return kd < 30 ? 'Easy' : kd < 50 ? 'Possible' : 'Hard';
}
