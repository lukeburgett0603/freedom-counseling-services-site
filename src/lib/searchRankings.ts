// Search rankings, three tabs (approved by Luke 01/02/2027; Counselor Marking
// Co./platform-ux/screens/search-rankings/): every tracked search (Overview),
// one row per page (What to do), and searches no page covers (New searches).
// Pure rules, tested by scripts/test-search-rankings.mjs. The slip rule is in
// supabase/functions/_shared/searchSlips.ts; "same topic" is searchTargets.ts.
import { currentSlip, rankingUrl, weekly, LIST_WEEKS, SLIP_PLACES, type Slip } from '../../supabase/functions/_shared/searchSlips';
import { core, placeWords } from '../../supabase/functions/_shared/searchTargets';
import { pageForUrl, placeText, usDay, type PageGuide, type RankRow, type WorkPage } from './pageWork';

export const WEEKS_SHOWN = 8;
export interface TrackedSearch { id: string; keyword: string; search_volume: number | null; status: string }

export interface SearchRow {
  search: TrackedSearch;
  /** Last 8 weekly checks, oldest first. */
  spots: (number | null)[];
  checked: boolean;
  now: number | null;
  /** The spot it's normally in, from the checks before this one. */
  usual: number | null;
  /** In the list in at least two of the three checks before, gone in this one. */
  missedThisWeek: boolean;
  slip: Slip | null;
  page: WorkPage | null;
  /** Google shows the page for it, the page was written for it, or the page is about the same thing. */
  how: 'shown' | 'written' | 'topic' | null;
  /** A page that's been started for it but isn't published. */
  draft: WorkPage | null;
}

const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const live = (p: WorkPage) => p.status === 'content-complete';
// Pages that aren't about one kind of help, so they never "cover" a topic.
const NOT_A_TOPIC = new Set(['Contact', 'Blog Index', 'Service Areas Overview']);

// Different words for one thing: full names and initials, men and male.
const SAME_THING: [RegExp, string][] = [
  [/\b(fe)male\b|\bwomen'?s?\b|\bwoman\b|\bfemales\b/g, 'women'],
  [/\bmales?\b|\bmen'?s?\b/g, 'men'],
  [/\bexposure (and|&) response prevention\b/g, 'erp'],
  [/\bcognitive behaviou?ral\b/g, 'cbt'],
  [/\bdialectical behaviou?r(al)?\b/g, 'dbt'],
  [/\bacceptance (and|&) commitment\b/g, 'act'],
  [/\binternal family systems?\b/g, 'ifs'],
  [/\beye movement desensitization (and|&) reprocessing\b/g, 'emdr'],
  [/\bobsessive[ -]compulsive( disorder)?\b/g, 'ocd'],
];

/** What a search is about, without the town, "near me" or words for a counselor. */
export function topicOf(text: string | null | undefined, place: Set<string>): Set<string> {
  const t = core(SAME_THING.reduce((v, [re, to]) => v.replace(re, to), (text ?? '').toLowerCase()), place);
  t.delete('care');
  return t;
}

/**
 * The page already about the same thing: every topic word is in the page's
 * name or main search. A search with no topic ("counselor anytown") is the
 * homepage's. The closest match wins, and a page beats an article.
 */
export function coveringPage(search: string, pages: WorkPage[], place: Set<string>): WorkPage | null {
  const want = topicOf(search, place);
  if (!want.size) return pages.find((p) => p.page_type === 'Homepage') ?? null;
  const fits = pages
    .filter((p) => !NOT_A_TOPIC.has(p.page_type))
    .map((p) => ({ p, has: new Set([...topicOf(p.title, place), ...topicOf(p.focus_keyword, place)]) }))
    .filter(({ has }) => [...want].every((w) => has.has(w)));
  fits.sort((a, b) => Number(a.p.page_type === 'Blog Post') - Number(b.p.page_type === 'Blog Post') || a.has.size - b.has.size);
  if (fits.length || want.size < 2) return fits[0]?.p ?? null;
  // "Anxiety and depression" with a page for each needs no third page.
  const each = [...want].map((w) => coveringPage(w, pages, place));
  return each.every((p) => p && p.page_type !== 'Blog Post') ? each[0] : null;
}

/** Pages Google shows that aren't in our list (a site built somewhere else), named from their address. */
export function pagesFromGoogle(ranks: RankRow[], pages: WorkPage[]): WorkPage[] {
  const out = new Map<string, WorkPage>();
  for (const url of new Set(ranks.map((r) => r.ranking_url))) {
    if (!url || pageForUrl(url, pages)) continue;
    const slug = url.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '').toLowerCase();
    if (out.has(slug)) continue;
    out.set(slug, {
      id: `url:${slug}`, slug, focus_keyword: null, status: 'content-complete', page_type: slug ? 'Other' : 'Homepage',
      title: slug ? nameFor(slug.split('/').pop()!.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')) : 'Home',
    });
  }
  return [...out.values()];
}

const SHORT = new Set(['emdr', 'ocd', 'adhd', 'ptsd', 'cbt', 'dbt', 'act', 'ifs', 'erp', 'lgbtq', 'lgbtq+']);
/** "emdr therapy near me" -> "EMDR Therapy": a first name for a page. */
export function nameFor(search: string, place: Set<string> = new Set()): string {
  const words = norm(search).replace(/\bnear me\b/, '').replace(/,/g, ' ').split(' ').filter((w) => w && !place.has(w) && !/^(ky|kentucky|in|indiana)$/.test(w));
  return words.map((w, i) => (SHORT.has(w) ? w.toUpperCase() : i && /^(for|and|of|the|with|to|a)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
}

const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)];

export function searchRows(o: { searches: TrackedSearch[]; ranks: RankRow[]; pages: WorkPage[]; town?: string | null }): SearchRow[] {
  const place = placeWords(o.town);
  const pages = o.pages.filter((p) => p.status !== 'archived');
  const all = [...pages, ...pagesFromGoogle(o.ranks, o.pages)];
  const up = all.filter(live);
  const started = all.filter((p) => !live(p));
  const byId = new Map<string, RankRow[]>();
  for (const r of o.ranks) byId.set(r.target_keyword_id, [...(byId.get(r.target_keyword_id) ?? []), r]);

  return o.searches.map((search) => {
    const mine = byId.get(search.id) ?? [];
    const h = weekly(mine);
    const spots = h.slice(-WEEKS_SHOWN).map((c) => c.position);
    const now = h.length ? h[h.length - 1].position : null;
    const before = h.slice(0, -1);
    const lately = before.slice(-3).filter((c) => c.position !== null).length;
    const found = before.slice(-4).map((c) => c.position).filter((p): p is number => p !== null);

    const shown = pageForUrl(rankingUrl(mine), up);
    const written = up.find((p) => p.focus_keyword && norm(p.focus_keyword) === norm(search.keyword));
    const topic = shown || written ? null : coveringPage(search.keyword, up, place);
    const page = shown ?? written ?? topic;
    return {
      search, spots, now, page,
      checked: h.length > 0,
      usual: found.length >= 2 ? middle(found) : null,
      missedThisWeek: h.length > 1 && now === null && lately >= 2,
      slip: currentSlip(mine),
      how: shown ? 'shown' : written ? 'written' : topic ? 'topic' : null,
      draft: page ? null : started.find((p) => norm(p.focus_keyword) === norm(search.keyword)) ?? coveringPage(search.keyword, started.filter((p) => p.page_type !== 'Blog Post'), place),
    } satisfies SearchRow;
  });
}

const last = (r: SearchRow) => r.now ?? 999;
/** Paused searches last, then the best spot first, then the busiest search. */
export const byBestSpot = (a: SearchRow, b: SearchRow) =>
  Number(a.search.status === 'paused') - Number(b.search.status === 'paused') ||
  last(a) - last(b) ||
  Number(b.missedThisWeek) - Number(a.missedThisWeek) ||
  (b.search.search_volume ?? 0) - (a.search.search_volume ?? 0);

/** A slip that has lasted long enough to act on (four weeks). */
export const lastingSlip = (r: SearchRow) => (r.slip && r.slip.weeks >= LIST_WEEKS ? r.slip : null);

export interface Counts { tracked: number; top3: number; page1: number; missing: number; missedThisWeek: number; up: number; down: number }
export function counts(rows: SearchRow[]): Counts {
  const on = rows.filter((r) => r.search.status !== 'paused');
  const moved = (r: SearchRow) => { const was = r.spots[r.spots.length - 2]; return r.now !== null && was != null ? was - r.now : 0; };
  return {
    tracked: on.length,
    top3: on.filter((r) => r.now !== null && r.now <= 3).length,
    page1: on.filter((r) => r.now !== null && r.now <= 10).length,
    missing: on.filter((r) => r.checked && r.now === null).length,
    missedThisWeek: on.filter((r) => r.missedThisWeek).length,
    up: on.filter((r) => moved(r) > 0).length,
    down: on.filter((r) => moved(r) < 0).length,
  };
}

/* ------------------------------------------------------ What to do */

export type PageGroup = 'first' | 'waiting' | 'page1' | 'back';
export interface PageRow {
  page: WorkPage;
  rows: SearchRow[];
  /** The search the row is about: the one that slipped, or the best spot. */
  lead: SearchRow;
  kind: 'guide' | 'near' | 'slipped' | 'dipped' | 'fixed' | 'page1' | 'back';
  guide: PageGuide | null;
  say: string;
  sub: string;
  tone: '' | 'good' | 'bad';
}

/** Weeks in a row at spots 11 to 20, counting back from now. */
export function weeksNear(spots: (number | null)[]): number {
  let n = 0;
  for (let i = spots.length - 1; i >= 0 && spots[i] !== null && spots[i]! > 10 && spots[i]! <= 20; i--) n++;
  return n;
}

/** Movement over the weeks shown, said only when it's 3 or more spots. */
export function trend(spots: (number | null)[]): { text: string; tone: '' | 'good' } {
  const now = spots[spots.length - 1];
  const at = spots.findIndex((p) => p !== null);
  const weeks = spots.length - 1 - at;
  if (now == null || at < 0 || weeks < 1) return { text: 'Started showing up this week', tone: '' };
  const from = spots[at]!;
  const span = `in ${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
  if (from - now >= SLIP_PLACES) return { text: `Up from #${from} ${span}`, tone: 'good' };
  if (now - from >= SLIP_PLACES) return { text: `Was #${from} ${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`, tone: '' };
  return { text: 'Holding steady', tone: '' };
}

export function pageRows(rows: SearchRow[], guides: PageGuide[]): Record<PageGroup, PageRow[]> {
  const out: Record<PageGroup, PageRow[]> = { first: [], waiting: [], page1: [], back: [] };
  const volume = (r: SearchRow) => r.search.search_volume ?? 0;
  const byPage = new Map<string, SearchRow[]>();
  for (const r of rows) {
    if (r.search.status === 'paused' || r.how !== 'shown' || !r.page) continue;
    byPage.set(r.page.id, [...(byPage.get(r.page.id) ?? []), r]);
  }
  for (const list of byPage.values()) {
    const page = list[0].page!;
    const guide = guides.find((g) => g.page_id === page.id && g.status !== 'closed') ?? null;
    const slipped = list.filter((r) => r.slip).sort((a, b) => Number(!!lastingSlip(b)) - Number(!!lastingSlip(a)) || volume(b) - volume(a));
    const best = [...list].sort(byBestSpot)[0];
    const forGuide = guide && list.find((r) => norm(r.search.keyword) === norm(guide.searches[0]?.search));
    const ordered = (lead: SearchRow) => [lead, ...list.filter((r) => r !== lead).sort(byBestSpot)];
    const add = (group: PageGroup, lead: SearchRow, rest: Omit<PageRow, 'page' | 'rows' | 'lead' | 'guide'>) => out[group].push({ page, rows: ordered(lead), lead, guide, ...rest });
    const down = (r: SearchRow, usual = r.slip?.usual) => (usual ? placeText(r.now, usual).text : r.now ? `#${r.now} on Google` : 'Not showing this week');

    if (guide?.status === 'ready') {
      const lead = forGuide || slipped[0] || best;
      add('first', lead, { kind: 'guide', say: down(lead, guide.searches[0]?.usual), sub: guide.down_since ? `Down since ${usDay(guide.down_since)}` : '', tone: 'bad' });
    } else if (guide?.status === 'fixed') {
      const lead = forGuide || slipped[0] || best;
      add('waiting', lead, { kind: 'fixed', say: `Fixed ${usDay(guide.fixed_at)}`, sub: guide.check_on ? `We check it ${usDay(guide.check_on)}` : '', tone: '' });
    } else if (slipped[0] && lastingSlip(slipped[0])) {
      add('waiting', slipped[0], { kind: 'slipped', say: down(slipped[0]), sub: `Down since ${usDay(slipped[0].slip!.since)}`, tone: 'bad' });
    } else if (best.now !== null && best.now <= 10) {
      const t = trend(best.spots);
      add('page1', best, { kind: 'page1', say: best.now === 1 ? 'The first result' : best.now <= 3 ? 'In the top 3' : 'On page 1', sub: t.text, tone: t.tone });
    } else if (slipped[0]) {
      add('waiting', slipped[0], { kind: 'dipped', say: down(slipped[0]), sub: `Since ${usDay(slipped[0].slip!.since)}`, tone: '' });
    } else if (best.now === null) {
      // Gone from every search this week, and not long enough to call it a slip.
      if (best.missedThisWeek) add('waiting', best, { kind: 'dipped', say: 'Not found this week', sub: best.usual ? `Usually #${best.usual}` : '', tone: '' });
    } else if (best.now <= 20) {
      const t = trend(best.spots);
      add('first', best, { kind: 'near', say: `${best.now - 10} ${best.now === 11 ? 'spot' : 'spots'} from page 1`, sub: t.text, tone: t.tone });
    } else {
      const t = trend(best.spots);
      add('back', best, { kind: 'back', say: `Page ${Math.ceil(best.now / 10)}`, sub: t.text, tone: t.tone });
    }
  }
  const spot = (a: PageRow, b: PageRow) => last(a.lead) - last(b.lead) || volume(b.lead) - volume(a.lead);
  out.first.sort((a, b) => Number(b.kind === 'guide') - Number(a.kind === 'guide') || (a.kind === 'guide' ? volume(b.lead) - volume(a.lead) : spot(a, b)));
  out.waiting.sort((a, b) => Number(b.kind === 'slipped') - Number(a.kind === 'slipped') || volume(b.lead) - volume(a.lead));
  out.page1.sort(spot);
  out.back.sort(spot);
  return out;
}

/* ------------------------------------------- Pages to link from */

export interface PageText { id: string; title: string; slug: string; page_type: string; focus_keyword: string | null; status: string; category: string | null; text: string }
const NO_LINKS_FROM = new Set(['Contact', 'Blog Index', 'Service Areas Overview', 'Homepage']);

/** True when the words already link to this address ("/grief-counseling" or "/grief-counseling/"). */
export const linksTo = (text: string, slug: string) =>
  new RegExp(`\\]\\((?:https?://[^/)]+)?/${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/?(?:[#?][^)]*)?\\)`, 'i').test(text);

/** Up to two of the practice's own pages on the same topic that don't link to this page yet. */
export function linkFrom(target: { id: string; slug: string; title: string; focus_keyword: string | null }, texts: PageText[], town?: string | null): PageText[] {
  const place = placeWords(town);
  const topic = new Set([...topicOf(target.title, place), ...topicOf(target.focus_keyword, place)]);
  if (!topic.size || !target.slug) return [];
  return texts
    .filter((t) => t.id !== target.id && t.status === 'content-complete' && !NO_LINKS_FROM.has(t.page_type) && !/^(privacy-policy|terms-of-service|ai-info|fees)$/.test(t.slug) && !linksTo(t.text, target.slug))
    .map((t) => {
      const named = [...topicOf(`${t.title} ${t.focus_keyword ?? ''}`, place)].filter((w) => topic.has(w)).length;
      const filed = [...topicOf(t.category, place)].filter((w) => topic.has(w)).length;
      let said = 0;
      for (const w of t.text.toLowerCase().match(/[a-z]{3,}/g) ?? []) { if (topicOf(w, place).size && topic.has([...topicOf(w, place)][0])) said++; if (said >= 6) break; }
      return { t, score: named * 6 + filed * 6 + said };
    })
    // One passing mention isn't the same topic.
    .filter(({ score }) => score >= 3)
    .sort((a, b) => b.score - a.score || a.t.title.localeCompare(b.t.title))
    .slice(0, 2)
    .map(({ t }) => t);
}

/* ------------------------------------------------- New searches */

export interface GapRow { keyword: string; search_volume: number | null; competitor_domain: string }
export function newSearches(o: { rows: SearchRow[]; gaps: GapRow[]; pages: WorkPage[]; ranks: RankRow[]; town?: string | null }) {
  const place = placeWords(o.town);
  const pages = [...o.pages.filter((p) => p.status !== 'archived'), ...pagesFromGoogle(o.ranks, o.pages)];
  const volume = (n: number | null) => n ?? 0;
  // Two wordings of one search ("emdr therapy", "emdr therapist") need one page.
  const key = (s: string) => [...core(s, place)].sort().join(' ');
  const noPage = new Map<string, { row: SearchRow; others: string[] }>();
  for (const row of o.rows.filter((r) => r.search.status !== 'paused' && !r.page && !r.draft && r.now === null && !r.missedThisWeek).sort((a, b) => volume(b.search.search_volume) - volume(a.search.search_volume))) {
    const k = key(row.search.keyword);
    if (noPage.has(k)) noPage.get(k)!.others.push(row.search.keyword);
    else noPage.set(k, { row, others: [] });
  }
  const tracked = new Set(o.rows.map((r) => key(r.search.keyword)));
  const others = new Map<string, GapRow>();
  for (const g of [...o.gaps].sort((a, b) => volume(b.search_volume) - volume(a.search_volume))) {
    const k = key(g.keyword);
    if (!others.has(k) && !tracked.has(k) && !coveringPage(g.keyword, pages, place)) others.set(k, g);
  }
  return { noPage: [...noPage.values()], others: [...others.values()] };
}
