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
import { SEARCH_KINDS, type Framework, type PageKind } from '../designs/frameworks.ts';
import type { CopyMatch } from './places';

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
  fix?: { section?: string; field?: 'h1' | 'meta_title' | 'meta_description' | 'faqs'; href?: string };
  /** Sentences to show under the message (the copy check). */
  sentences?: string[];
  /** An ⓘ term that explains the message. */
  term?: string;
}

export interface CheckInput {
  pageKind: PageKind;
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
  /** Another page already aiming at this search. */
  sameSearch?: { title: string } | null;
  /** The page is already live, so its search can't be changed here. */
  live?: boolean;
  /** Facts from Business info and Counselor settings, for the kinds that show them. */
  facts?: { reason?: string | null; place?: string | null; hasRates?: boolean; hasPhone?: boolean; hasAddress?: boolean; hasHours?: boolean };
  /** Location pages: the closest of the other location pages. */
  copy?: CopyMatch | null;
}

// Contact, Fees and the Locations overview are short on purpose.
export const WORD_TARGETS: Partial<Record<PageKind, number>> = { service: 700, home: 500, profile: 400, about: 400, services: 400, counselors: 300, location: 500 };
const KIND_LABELS: Partial<Record<PageKind, string>> = { service: 'Service pages', home: 'Homepages', profile: 'Counselor pages', about: 'About pages', services: 'Services pages', counselors: 'Counselors pages', location: 'Location pages' };
// Sections that fill themselves in, so there's nothing to write.
export const AUTO_KINDS = ['team', 'faq', 'related', 'credentials', 'card', 'top', 'services', 'places', 'formats', 'rates', 'gfe', 'ways', 'crisis', 'office', 'format'];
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
  // Contact, the Locations overview and legal pages have no target search.
  const target = SEARCH_KINDS.includes(input.pageKind) ? input.targetSearch.trim() : '';

  // Required sections have words.
  for (const s of input.framework.sections) {
    const on = !s.optional || (input.enabledOptional ?? []).includes(s.id);
    if (!s.required || !on || AUTO_KINDS.includes(s.kind)) continue;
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

  // One page per search (approved 12/28/2026). A page that's already live
  // can't pick another search here, so there it's a tip, not a stop.
  if (target && input.sameSearch !== undefined) {
    const other = input.sameSearch;
    add({
      id: 'search:one-page', ok: !other, level: input.live ? 'warn' : 'block', label: 'One page per search',
      message: other ? `Your ${other.title} page already aims at "${target}". When two of your pages aim at the same search, Google picks one and often ranks both lower. Pick a different search for this page, or leave this one to ${other.title}.` : '',
      term: other ? 'Search collision (cannibalization)' : undefined,
    });
  }

  const facts = input.facts ?? {};
  if (input.pageKind === 'location') {
    const hasReason = !!facts.reason && !!facts.place;
    add({ id: 'location:reason', ok: hasReason, level: 'block', label: "Say what's true about serving this place", message: hasReason ? '' : "Pick what's true about serving this place. Google wants a real reason for a page like this.", fix: { section: 'place' } });
    if (facts.place) {
      const ok = firstAnswer(input).toLowerCase().includes(facts.place.toLowerCase());
      add({ id: 'location:place', ok, level: 'warn', message: ok ? '' : `This page doesn't say who you help in ${facts.place} yet. Put it in the first paragraph.`, fix: { section: 'answer' } });
    }
    const c = input.copy;
    add({
      id: 'location:copy', ok: !c?.tooClose, level: 'block', label: 'Words about this place, not a copy of another page',
      message: c?.tooClose ? `This page is too close to your ${c.title} page. ${c.same.length} of its ${c.total} sentences are the same. Google can rank copied location pages lower, and it may lower both of them. Rewrite the marked sentences so they're about ${facts.place || 'this place'}.` : '',
      sentences: c?.tooClose ? c.same : undefined, term: c?.tooClose ? 'Doorway page' : undefined, fix: { section: 'answer' },
    });
  }
  if (input.pageKind === 'fees') {
    add({ id: 'fees:rates', ok: facts.hasRates !== false, level: 'block', label: 'Your counselors\' rates are set', message: facts.hasRates !== false ? '' : 'Your counselors\' rates aren\'t set, so this page has no prices to show. Add them in Counselor settings.', fix: { href: '/admin/counselor-settings' } });
  }
  if (input.pageKind === 'contact') {
    // Without a phone number there's no other way to reach the practice. A
    // practice that only meets online may have no address, so that's a tip.
    const missing = 'Your phone, address or hours are missing. Add them in Business info.';
    add({ id: 'contact:phone', ok: facts.hasPhone !== false, level: 'block', label: 'Your phone number is in Business info', message: facts.hasPhone !== false ? '' : missing, fix: { href: '/admin/content/business-info' } });
    const rest = facts.hasAddress !== false && facts.hasHours !== false;
    if (facts.hasPhone !== false) add({ id: 'contact:details', ok: rest, level: 'warn', message: rest ? '' : missing, fix: { href: '/admin/content/business-info' } });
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
  const label = KIND_LABELS[input.pageKind];
  const wOk = !need || words >= need;
  add({ id: 'search:words', ok: wOk, level: 'warn', message: wOk ? '' : `This page has ${words} words. ${label} need about ${need} to cover the topic well for visitors and Google.` });

  const related = (input.related ?? []).filter((r) => r.toLowerCase() !== target.toLowerCase());
  if (related.length) {
    const hs = headings(input);
    const used = related.some((r) => hs.some((h) => containsSearch(h, r)));
    add({ id: 'search:related-h2', ok: used, level: 'warn', message: used ? '' : `No section heading uses a related search. Try one of these: ${related.slice(0, 3).join(', ')}.` });
  }

  const showsFaqs = input.framework.pageKind === 'profile' || input.framework.sections.some((s) => s.kind === 'faq');
  const faqOk = !showsFaqs || input.faqs.filter((q) => q.question && q.answer).length >= 3;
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
