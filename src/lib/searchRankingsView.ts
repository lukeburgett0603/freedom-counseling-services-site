// What the three Search rankings tabs share: one load, the spot badge and the
// little history line. Rules: src/lib/searchRankings.ts.
import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchRankHistory, type TargetKeyword } from './seoInsights';
import { searchRows, type SearchRow } from './searchRankings';
import { usDay, type RankRow, type WorkPage } from './pageWork';

export const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
export const monthly = (n: number | null) => (n ? `${n.toLocaleString('en-US')} searches a month` : 'No monthly number yet');

export type SitePage = WorkPage & { framework: string | null };
export interface SearchData { searches: TargetKeyword[]; ranks: RankRow[]; pages: SitePage[]; rows: SearchRow[]; town: string | null; doneForYou: boolean; connected: boolean; lastCheck: string }

export async function loadSearchData(supabase: SupabaseClient): Promise<SearchData> {
  const [searches, pages, biz, ranks] = await Promise.all([
    supabase.from('target_keywords').select('*').order('keyword', { ascending: true }),
    supabase.from('pages').select('id, title, slug, page_type, focus_keyword, status, framework').neq('status', 'archived'),
    supabase.from('business').select('address_locality, service_plan, site_mode').maybeSingle(),
    // Same window as "What to work on", so both screens agree on what slipped.
    fetchRankHistory<RankRow>(supabase, 140, 'id, target_keyword_id, position, checked_at, ranking_url'),
  ]);
  const error = searches.error ?? pages.error ?? biz.error;
  if (error) throw error;
  const town = biz.data?.address_locality ?? null;
  const list = (searches.data ?? []) as TargetKeyword[];
  const site = (pages.data ?? []) as SitePage[];
  return {
    searches: list, ranks, pages: site, town,
    rows: searchRows({ searches: list, ranks, pages: site, town }),
    doneForYou: biz.data?.service_plan === 'done_for_you',
    connected: biz.data?.site_mode === 'connected',
    lastCheck: usDay(ranks.reduce((m, r) => (r.checked_at > m ? r.checked_at : m), '')),
  };
}

export const spotBadge = (now: number | null, bad = false) => {
  const tone = bad ? 's-bad' : now === null ? 's-none' : now <= 3 ? 's-top' : now <= 10 ? 's-p1' : now <= 30 ? 's-p2' : '';
  return `<span class="s-pos ${tone}"><span aria-hidden="true">${now ?? '—'}</span><span class="sr-only">${now === null ? "Not in Google's first 100" : `Number ${now} on Google`}</span></span>`;
};

// Better spots sit higher, with a gap where the site wasn't showing. Each line
// uses its own range so the direction is easy to see. The dashes are page 1.
export function historyLine(spots: (number | null)[]): string {
  const found = spots.filter((p): p is number => p !== null);
  if (found.length < 2) return '<span class="s-spark s-spark-empty"></span>';
  const W = 120, H = 34, P = 3;
  const lo = Math.max(1, Math.min(...found) - 2);
  const hi = Math.max(...found) + 2;
  const x = (i: number) => P + (i / Math.max(spots.length - 1, 1)) * (W - 2 * P);
  const y = (pos: number) => P + ((pos - lo) / Math.max(hi - lo, 1)) * (H - 2 * P);
  let d = '';
  spots.forEach((p, i) => { if (p !== null) d += `${i && spots[i - 1] !== null ? 'L' : 'M'}${x(i).toFixed(1)},${y(p).toFixed(1)} `; });
  const end = spots[spots.length - 1];
  return `<svg class="s-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">${10 > lo && 10 < hi ? `<line x1="0" x2="${W}" y1="${y(10.5).toFixed(1)}" y2="${y(10.5).toFixed(1)}" class="s-p1line"/>` : ''}<path d="${d.trim()}" class="s-path"/>${end != null ? `<circle cx="${x(spots.length - 1).toFixed(1)}" cy="${y(end).toFixed(1)}" r="2.6" class="s-end"/>` : ''}</svg>`;
}
