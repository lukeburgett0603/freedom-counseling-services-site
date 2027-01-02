// Loading the saved weekly Google checks. What they mean is worked out in
// src/lib/searchRankings.ts.

import type { SupabaseClient } from '@supabase/supabase-js';

export interface TargetKeyword {
  id: string;
  keyword: string;
  search_volume: number | null;
  priority: 'high' | 'medium' | 'low';
  status: 'active' | 'paused' | 'achieved';
  notes: string | null;
  // The tracked-keyword id *within* this client's one shared SerpWatcher
  // tracking (business.mangools_tracking_id) — not a tracking id itself.
  // See 0060_seo_insights_mangools_ids.sql for why this was renamed from
  // mangools_tracking_id after real Mangools API-docs research showed a
  // tracking covers a client's whole domain, not one keyword.
  mangools_tracked_keyword_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface RankSnapshot {
  id: string;
  target_keyword_id: string;
  checked_at: string;
  position: number | null;
  ranking_url: string | null;
}

export interface GapSnapshot {
  id: string;
  keyword: string;
  search_volume: number | null;
  competitor_domain: string;
  checked_at: string;
}

// The most recent competitor-gap batch only — gap data is a point-in-time
// comparison, not a per-keyword history the way rank snapshots are, so
// the dashboard only ever shows the latest run's results.
export function latestGapBatch(snapshots: GapSnapshot[]): GapSnapshot[] {
  if (snapshots.length === 0) return [];
  const latestCheckedAt = Math.max(...snapshots.map((s) => new Date(s.checked_at).getTime()));
  // Same run's rows share the same batch timestamp in practice (all
  // inserted in one refresh-seo-rankings invocation), but compare by
  // date only (not exact ms) to tolerate any tiny per-row insert drift.
  const latestDate = new Date(latestCheckedAt).toDateString();
  return snapshots.filter((s) => new Date(s.checked_at).toDateString() === latestDate);
}

// ---------------------------------------------------------------------------
// History windows (2026-11-18). Ranking and competitor-gap history grow every
// week (Freedom: about 77 ranking rows and 96 gap rows a week) and a Supabase
// request returns at most 1,000 rows. Fetching the whole history on every
// visit would quietly cut rows off (ranking history crosses 1,000 within a
// few months) and download more each week for nothing. Screens fetch only the
// window they show, counted back from the newest check (not from today), so
// a paused weekly refresh still shows the last results.

const DAY_MS = 86_400_000;
const PAGE = 1000;

async function windowStart(supabase: SupabaseClient, table: string, days: number): Promise<string | null> {
  const { data } = await supabase.from(table).select('checked_at').order('checked_at', { ascending: false }).limit(1);
  const newest = (data?.[0] as { checked_at?: string } | undefined)?.checked_at;
  return newest ? new Date(new Date(newest).getTime() - days * DAY_MS).toISOString() : null;
}

async function rowsSince<T>(supabase: SupabaseClient, table: string, columns: string, since: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .gte('checked_at', since)
      .order('checked_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Ranking rows (newest first) from the newest check back `days` days. */
export async function fetchRankHistory<T = RankSnapshot>(supabase: SupabaseClient, days: number, columns = '*'): Promise<T[]> {
  const since = await windowStart(supabase, 'keyword_rank_snapshots', days);
  return since ? rowsSince<T>(supabase, 'keyword_rank_snapshots', columns, since) : [];
}

/** Ranking rows checked between two times, for looking back at one month. */
export async function fetchRanksBetween<T = RankSnapshot>(supabase: SupabaseClient, from: string, to: string, columns = '*'): Promise<T[]> {
  const rows: T[] = [];
  for (let at = 0; ; at += PAGE) {
    const { data, error } = await supabase.from('keyword_rank_snapshots').select(columns)
      .gte('checked_at', from).lte('checked_at', to)
      .order('checked_at', { ascending: false }).order('id', { ascending: true }).range(at, at + PAGE - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Competitor-gap rows from the latest weekly run only (what the page shows). */
export async function fetchLatestGapRows(supabase: SupabaseClient): Promise<GapSnapshot[]> {
  const since = await windowStart(supabase, 'keyword_gap_snapshots', 1);
  return since ? latestGapBatch(await rowsSince<GapSnapshot>(supabase, 'keyword_gap_snapshots', '*', since)) : [];
}
