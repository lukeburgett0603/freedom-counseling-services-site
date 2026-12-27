// "Do two pages aim at the same search?" Ported from the knowledge base's
// client-site-system/tools/check_search_targets.py (the pre-launch gate),
// so a page created in the Page Builder passes the same test as a page we
// plan by hand. Pure functions: used by check-page-target and its tests.

const CARE = new Set(['therapist', 'therapists', 'therapy', 'therapies', 'counselor', 'counselors',
  'counsellor', 'counsellors', 'counseling', 'counselling', 'psychotherapy',
  'psychotherapist', 'psychologist', 'psychologists']);
const DROP = new Set(['near', 'me', 'in', 'for', 'a', 'an', 'the', 'and', 'of', 'to', 'with', 'my',
  'services', 'service', 'best', 'top', 'local', 'ky', 'kentucky', 'indiana',
  'treatment', 'help', 'session', 'sessions', 'office', 'practice']);
const SAME: Record<string, string> = {
  couples: 'couples', couple: 'couples', marriage: 'couples', marital: 'couples',
  teen: 'youth', teens: 'youth', teenager: 'youth', adolescent: 'youth',
  child: 'youth', children: 'youth', kids: 'youth', kid: 'youth',
};

/** Words of the practice's own city or area. A local practice's "teen counseling"
 *  and "teen counseling louisville" are one search, so these are dropped too. */
export function placeWords(...names: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  for (const n of names) for (const w of (n ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? []) if (!DROP.has(w)) out.add(w);
  return out;
}

/** The words that decide what a search means ("care" stands for therapist/counselor/therapy). */
export function core(text: string | null | undefined, place: Set<string> = new Set()): Set<string> {
  const out = new Set<string>();
  for (let w of (text ?? '').toLowerCase().replace(/'/g, '').match(/[a-z0-9]+/g) ?? []) {
    if (CARE.has(w)) { out.add('care'); continue; }
    if (DROP.has(w) || place.has(w)) continue;
    w = SAME[w] ?? w;
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    out.add(w);
  }
  return out;
}

export function normalizeSearch(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

/** Share of meaning words two searches have in common (0 to 1). */
export function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / new Set([...a, ...b]).size;
}

export interface TargetPage { id: string; title: string; slug: string; focus_keyword: string | null }

/** Pages whose search means the same as `search` (word for word, after normalizing). */
export function sameMeaning(search: string, pages: TargetPage[], place: Set<string> = new Set()): TargetPage[] {
  const c = core(search, place);
  return pages.filter((p) => p.focus_keyword && sameSet(core(p.focus_keyword, place), c));
}

// The pre-launch gate compares pairs sharing half their meaning words. A
// new page is usually a narrower version of an existing one ("EMDR for
// first responders" next to "EMDR therapy"), which shares less, so the
// builder compares from 40%: stricter, and at most 3 extra lookups.
export const LOOK_ALIKE = 0.4;

/** Pages close enough that Google's results should be compared. */
export function lookAlike(search: string, pages: TargetPage[], place: Set<string> = new Set()): TargetPage[] {
  const c = core(search, place);
  const k = (p: TargetPage) => core(p.focus_keyword, place);
  return pages
    .filter((p) => p.focus_keyword && !sameSet(k(p), c) && overlap(k(p), c) >= LOOK_ALIKE)
    .sort((a, b) => overlap(k(b), c) - overlap(k(a), c));
}

/** How many of Google's top 10 results two searches share; 4 or more means Google sees one search. */
export function sharedResults(a: string[], b: string[]): number {
  const norm = (u: string) => u.split('#')[0].replace(/\/$/, '');
  const set = new Set(a.slice(0, 10).map(norm));
  return b.slice(0, 10).map(norm).filter((u) => set.has(u)).length;
}

export const SHARED_LIMIT = 4;
export const LOW_DEMAND = 10;
