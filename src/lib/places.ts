// Place rules for location pages (Page Builder, other page kinds; approved by
// Luke 12/28/2026). Pure functions shared by the site, the admin and the tests.
//
// 1. Licensing is a fact, not a sentence: whether a place can meet online
//    comes from the counselors' license states (Counselor settings).
// 2. No city-swapped copies: Google treats near-identical location pages as
//    doorway pages, so publishing compares a page with the others.

export const STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

export type LocationReason = 'office' | 'drive' | 'online';

interface Licensed { license_state?: string | null; telehealth_available?: boolean | null; in_person?: boolean | null }

/** "KY", "ky" or "kentucky" -> "Kentucky". Anything else comes back as typed. */
export function stateName(s: string | null | undefined): string {
  const t = (s ?? '').trim();
  const byCode = STATES[t.toUpperCase()];
  if (byCode) return byCode;
  return Object.values(STATES).find((n) => n.toLowerCase() === t.toLowerCase()) ?? t;
}

export function licensedStates(c: Licensed): string[] {
  return (c.license_state ?? '').split(/[,;\/&\n]| and /i).map(stateName).filter(Boolean);
}

/** Every state someone on the team is licensed in. */
export function teamStates(team: Licensed[]): string[] {
  return [...new Set(team.flatMap(licensedStates))].sort();
}

/** Counselors who may meet online with someone who is in this state. */
export function canMeetOnline<T extends Licensed>(state: string, team: T[]): T[] {
  const s = stateName(state);
  return team.filter((c) => !!c.telehealth_available && licensedStates(c).includes(s));
}

/** Counselors who see clients from a place: in person, or online where licensed. */
export function counselorsFor<T extends Licensed>(place: { reason?: string | null; state?: string | null }, team: T[]): T[] {
  const online = place.state ? canMeetOnline(place.state, team) : [];
  if (place.reason === 'online') return online;
  return team.filter((c) => c.in_person !== false || online.includes(c));
}

const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/**
 * "In person or online" for one state, from license states (approved wording,
 * copy/02-other-pages.md section E). Empty when no license state has been
 * entered yet: the page then says nothing rather than something untrue.
 */
export function formatSentence(state: string | null | undefined, team: Licensed[], officeCity: string | null | undefined): string {
  const s = stateName(state);
  const states = teamStates(team);
  if (!s || !states.length) return '';
  const inPerson = !!officeCity && team.some((c) => c.in_person !== false);
  const online = canMeetOnline(s, team).length > 0;
  if (online && inPerson) return `Meet with us in person in ${officeCity}, or online from anywhere in ${s}.`;
  if (online) return `Meet with us online from anywhere in ${s}.`;
  if (!inPerson) return '';
  if (states.includes(s)) return `Meet with us in person in ${officeCity}.`;
  return `Clients from ${s} meet with us in person at our ${officeCity} office. Our counselors are licensed in ${list(states)}, so we can't meet online with someone who is in ${s}.`;
}

// ---------------------------------------------------------------------------
// The copy check

/** Share of a page's own sentences that may match one other location page. */
export const COPY_LIMIT = 0.4;
/** Fewer sentences than this is too little to judge. */
export const COPY_MIN = 4;
// The same on every page by nature (what a service is, the faith statement),
// or filled in from settings. Measured on Freedom's three location pages
// (12/28/2026): real pages match 21% at most, a city-swapped copy 100%.
const NOT_COMPARED = /^(request|cost|faq|team|card|proof|urgency|faith|links|links2|here)\.|^hero\.(eyebrow|trust|image|media)$|\.heading$|^facts$/;

const strip = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_#>`]/g, '').replace(/^\s*[-•]\s*/, '').trim();

/** The sentences a practice wrote on a location page. */
export function pageSentences(blocks: Map<string, unknown>, keys?: Set<string>): string[] {
  const out: string[] = [];
  const add = (v: unknown) => {
    if (typeof v !== 'string') return;
    for (const line of v.split(/\n+/)) for (const s of strip(line).split(/(?<=[.!?])\s+/)) if ((s.match(/[a-z0-9']+/gi) ?? []).length >= 5) out.push(s.trim());
  };
  for (const [k, v] of blocks) {
    if (NOT_COMPARED.test(k) || (keys && !keys.has(k))) continue;
    if (typeof v === 'string') add(v);
    else if (Array.isArray(v)) for (const i of v as Record<string, unknown>[]) for (const f of ['body', 'text', 'quote']) add(i?.[f]);
  }
  return out;
}

/** A sentence's words with every place name taken out, so a swapped city still matches. */
function bones(s: string, places: string[]): Set<string> {
  let t = s.toLowerCase().replace(/[’']/g, '');
  for (const p of [...places].sort((a, b) => b.length - a.length)) if (p.trim()) t = t.split(p.toLowerCase().replace(/[’']/g, '')).join(' ');
  return new Set(t.match(/[a-z0-9]+/g) ?? []);
}

export interface CopyMatch { title: string; same: string[]; total: number; tooClose: boolean }

/** The other location page this one is closest to. */
export function closestCopy(mine: string[], others: { title: string; sentences: string[] }[], places: string[]): CopyMatch | null {
  let best: CopyMatch | null = null;
  const m = mine.map((s) => ({ s, b: bones(s, places) }));
  for (const o of others) {
    const theirs = o.sentences.map((s) => bones(s, places));
    const same = m.filter(({ b }) => b.size > 2 && theirs.some((t) => {
      const both = [...b].filter((w) => t.has(w)).length;
      return both / new Set([...b, ...t]).size >= 0.8;
    })).map((x) => x.s);
    if (!best || same.length > best.same.length) best = { title: o.title, same, total: mine.length, tooClose: mine.length >= COPY_MIN && same.length / mine.length > COPY_LIMIT };
  }
  return best;
}
