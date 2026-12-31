// "What to work on" (Your website, approved by Luke 12/31/2026): sorts the
// pages that slipped on Google, the new pages to create, and the fixed ones
// waiting on Google. Tested by scripts/test-page-work.mjs. The slip rule is in
// supabase/functions/_shared/searchSlips.ts; guides are page_guides (0112).
import { currentSlip, rankingUrl, type RankCheck } from '../../supabase/functions/_shared/searchSlips';

export interface GuideFix {
  title: string;
  what: string;
  starter?: string | null;
  /** The text block to change ("fees.body"), or "faqs". Blank: no one section. */
  block?: string | null;
  confidence: 'most_likely' | 'likely' | 'may';
}
export interface PageGuide {
  id: string;
  page_id: string;
  status: 'watching' | 'ready' | 'fixed' | 'closed';
  searches: { search: string; volume: number | null; usual: number; now: number | null; since?: string }[];
  guide: { going_on?: string; how_we_know?: string; fixes?: GuideFix[]; leave_alone?: string[]; why?: string; cant_fix?: string };
  done_fixes: number[];
  watch_reason: string | null;
  down_since: string | null;
  fixed_at: string | null;
  check_on: string | null;
}
export interface WorkPage { id: string; title: string; slug: string; page_type: string; focus_keyword: string | null; status: string }
export interface WorkSearch { id: string; keyword: string; search_volume: number | null }
export interface PageIdea { id: string; title: string; keyword: string | null; search_volume: number | null; offered_by?: string | null; content_type: string; status: string; linked_page_id: string | null }
export type RankRow = RankCheck & { target_keyword_id: string };

export interface Dip { page: WorkPage; search: string; usual: number; now: number | null; since: string; reason: string | null }
export interface PageWork {
  fix: { guide: PageGuide; page: WorkPage }[];
  create: { idea: PageIdea; now: number | null; tracked: boolean }[];
  /** Changes someone planned by hand for a page that exists. */
  planned: { idea: PageIdea; page: WorkPage | null }[];
  fixed: { guide: PageGuide; page: WorkPage }[];
  dips: Dip[];
}

export const CONFIDENCE: Record<GuideFix['confidence'], string> = { most_likely: 'Most likely to help', likely: 'Likely to help', may: 'May help' };

export const usDay = (iso: string | null) => { const [y, m, d] = (iso ?? '').slice(0, 10).split('-'); return d ? `${m}/${d}/${y}` : ''; };
const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const slugOf = (s: string) => s.replace(/^\/+|\/+$/g, '').toLowerCase();

/** The page an address Google showed belongs to. */
export function pageForUrl(url: string | null, pages: WorkPage[]): WorkPage | null {
  if (!url) return null;
  const path = slugOf(url.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, ''));
  return pages.find((p) => (path ? slugOf(p.slug) === path : p.page_type === 'Homepage')) ?? null;
}

/** "Page 2 on Google, was page 1" or "#9 on Google, was #4", and how loudly to say it. */
export function placeText(now: number | null, usual: number): { text: string; tone: 'bad' | 'warn' | 'good' } {
  if (now === null) return { text: `Not in Google's first 100, was #${usual}`, tone: 'bad' };
  if (now < usual + 3) return { text: `Back to #${now} on Google, was #${usual}`, tone: 'good' };
  const page = (n: number) => Math.ceil(n / 10);
  if (page(now) !== page(usual)) return { text: `Page ${page(now)} on Google, was page ${page(usual)}`, tone: 'bad' };
  return { text: `#${now} on Google, was #${usual}`, tone: 'warn' };
}

export function sortPageWork(o: { guides: PageGuide[]; ideas: PageIdea[]; pages: WorkPage[]; searches: WorkSearch[]; ranks: RankRow[] }): PageWork {
  const byId = new Map(o.pages.map((p) => [p.id, p]));
  const checks = new Map<string, RankRow[]>();
  for (const r of o.ranks) checks.set(r.target_keyword_id, [...(checks.get(r.target_keyword_id) ?? []), r]);
  const latest = new Map<string, number | null>();
  for (const s of o.searches) {
    const l = checks.get(s.id);
    if (l?.length) latest.set(norm(s.keyword), l.reduce((a, b) => (a.checked_at > b.checked_at ? a : b)).position);
  }
  // Each week's check updates a guide's "now" without waiting for the agents.
  const fresh = (g: PageGuide): PageGuide => ({ ...g, searches: g.searches.map((s) => ({ ...s, now: latest.has(norm(s.search)) ? latest.get(norm(s.search))! : s.now })) });
  const volume = (g: PageGuide) => Math.max(0, ...g.searches.map((s) => s.volume ?? 0));

  const work: PageWork = { fix: [], create: [], planned: [], fixed: [], dips: [] };
  const spoken = new Set<string>();
  for (const g of o.guides) {
    const page = byId.get(g.page_id);
    if (!page || g.status === 'closed' || !g.searches.length) continue;
    spoken.add(page.id);
    const guide = fresh(g);
    if (g.status === 'ready') work.fix.push({ guide, page });
    else if (g.status === 'fixed') work.fixed.push({ guide, page });
    else { const s = guide.searches[0]; work.dips.push({ page, search: s.search, usual: s.usual, now: s.now, since: g.down_since ?? s.since ?? '', reason: g.watch_reason }); }
  }
  work.fix.sort((a, b) => volume(b.guide) - volume(a.guide));
  work.fixed.sort((a, b) => (a.guide.check_on ?? '').localeCompare(b.guide.check_on ?? ''));

  // Pages that dipped and have no guide: one line each, biggest search first.
  for (const s of [...o.searches].sort((a, b) => (b.search_volume ?? 0) - (a.search_volume ?? 0))) {
    const mine = checks.get(s.id) ?? [];
    const slip = currentSlip(mine);
    if (!slip) continue;
    const page = pageForUrl(rankingUrl(mine), o.pages) ?? o.pages.find((p) => norm(p.focus_keyword) === norm(s.keyword));
    if (!page || page.page_type === 'Blog Post' || spoken.has(page.id)) continue;
    spoken.add(page.id);
    work.dips.push({ page, search: s.keyword, usual: slip.usual, now: slip.now, since: slip.since, reason: null });
  }

  for (const idea of o.ideas) {
    if (idea.status === 'published') continue;
    const page = idea.linked_page_id ? byId.get(idea.linked_page_id) ?? null : null;
    // A page someone already made for the idea is a page to finish, not one to create. Published, it's done.
    if (idea.content_type !== 'update_existing_page' && page?.status === 'content-complete') continue;
    if (idea.content_type === 'update_existing_page' || page) work.planned.push({ idea, page });
    else if (['service_page', 'who_we_serve_page'].includes(idea.content_type)) work.create.push({ idea, now: latest.get(norm(idea.keyword)) ?? null, tracked: latest.has(norm(idea.keyword)) });
  }
  work.create.sort((a, b) => (b.idea.search_volume ?? 0) - (a.idea.search_volume ?? 0));
  return work;
}
