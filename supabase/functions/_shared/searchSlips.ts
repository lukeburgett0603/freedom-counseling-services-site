// "Did this page slip on Google and stay down?" Pure functions, shared by the
// admin (Your website, What to work on) and copied to the growth agents.
// Rule (Luke, 12/31/2026): a search is down when it sits 3 or more places
// below its usual spot. The usual spot is saved when the slip starts, so a
// long slip can't become the new normal. Research starts at 3 weeks; the page
// goes on the list at 4 weeks if it's still down.

export const SLIP_PLACES = 3;
export const RESEARCH_WEEKS = 3;
export const LIST_WEEKS = 4;
const USUAL_MAX = 30; // spots past 30 jump around too much to read
const OFF_LIST = 101; // not in Google's first 100

export type RankCheck = { position: number | null; checked_at: string; ranking_url?: string | null };
export type Slip = {
  usual: number;
  now: number | null;
  since: string; // YYYY-MM-DD, the first check it was down
  lastCheck: string;
  /** Weekly checks it has been down, counted by the calendar, not by checks. */
  weeks: number;
};

const dayOf = (iso: string) => iso.slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(dayOf(b)) - Date.parse(dayOf(a))) / 86_400_000);

/** One check per week, oldest first. Two checks a day or so apart are one (the later counts). */
export function weekly(checks: RankCheck[]): RankCheck[] {
  const out: RankCheck[] = [];
  for (const c of [...checks].sort((a, b) => a.checked_at.localeCompare(b.checked_at))) {
    const last = out[out.length - 1];
    if (last && daysBetween(last.checked_at, c.checked_at) < 4) out[out.length - 1] = c;
    else out.push(c);
  }
  return out;
}

/** The slip a search is in right now, or null. Needs three weeks of history before it can say. */
export function currentSlip(checks: RankCheck[]): Slip | null {
  const h = weekly(checks);
  let slip: { usual: number; start: number } | null = null;
  for (let i = 3; i < h.length; i++) {
    const p = h[i].position ?? OFF_LIST;
    if (slip) {
      if (p < slip.usual + SLIP_PLACES) slip = null;
      continue;
    }
    const before = h.slice(Math.max(0, i - 4), i).map((x) => x.position ?? OFF_LIST).sort((a, b) => a - b);
    const usual = before[Math.floor((before.length - 1) / 2)];
    if (usual <= USUAL_MAX && p >= usual + SLIP_PLACES) slip = { usual, start: i };
  }
  if (!slip) return null;
  const last = h[h.length - 1];
  const first = h[slip.start];
  return {
    usual: slip.usual,
    now: last.position,
    since: dayOf(first.checked_at),
    lastCheck: dayOf(last.checked_at),
    weeks: Math.round(daysBetween(first.checked_at, last.checked_at) / 7) + 1,
  };
}

/**
 * The page Google usually shows for a search: the most common address in the
 * last 8 checks that had one (the newer wins a tie). Google sometimes swaps in
 * the homepage for a week, which shouldn't move the slip to another page.
 */
export function rankingUrl(checks: RankCheck[]): string | null {
  const recent = [...checks].sort((a, b) => b.checked_at.localeCompare(a.checked_at)).filter((c) => c.ranking_url).slice(0, 8);
  const count = (url: string) => recent.filter((c) => c.ranking_url === url).length;
  let best: string | null = null;
  for (const c of recent) if (best === null || count(c.ranking_url!) > count(best)) best = c.ranking_url!;
  return best;
}
