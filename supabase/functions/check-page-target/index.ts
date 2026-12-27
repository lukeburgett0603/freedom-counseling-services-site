// check-page-target: may a new page aim at this search? (Page Builder,
// approved by Luke 12/26/2026; plan in the knowledge base's
// page-builder/plan.md, "New pages: the collision check".)
//
// POST { search } with the owner's (or TMC's) session. Returns
//   { result: 'ok' | 'low_demand' | 'collision' | 'overlap', search,
//     monthly_searches, difficulty, conflict: {page_id, title, slug, search}?,
//     shared_results?, related: [{search, monthly_searches, difficulty}],
//     suggestions: [same shape], cached }
// or 429 { error: 'daily_limit', checked_today } past the daily cap,
// or 503 { error: 'search_data_down' } when Mangools can't answer: the
// check never passes a search it couldn't look up (nothing is saved).
//
// 1. Same meaning as another page's main search (therapist = counselor =
//    therapy, state names and "near me" dropped): collision, unless
//    Google's results show the two apart (0 to 3 of the top 10 shared).
// 2. Close but not the same: Google's top 10 for both; 4 or more shared
//    results = Google sees one search: overlap (blocked too).
// 3. Otherwise ok, or low_demand (a warning only) under 10 searches a month.
// Every result is saved in page_target_checks (service role only); the
// database lets builder_create_page create a page only for a search whose
// latest check (within 30 days) was ok or low_demand.
//
// Secrets: MANGOOLS_API_KEY (already set for rankings). Optional:
// PAGE_CHECK_DAILY_CAP (default 20 checks per person per day). Never logs
// anything but the endpoint path and status.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { core, placeWords, normalizeSearch, sameMeaning, lookAlike, sharedResults, SHARED_LIMIT, LOW_DEMAND, type TargetPage } from '../_shared/searchTargets.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const BASE = 'https://api.mangools.com/v3';
const US = 2840;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let last = 0;

async function mangools(path: string, init: RequestInit = {}): Promise<unknown | null> {
  const key = Deno.env.get('MANGOOLS_API_KEY');
  if (!key) return null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = last + 2000 - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    let res: Response;
    try {
      res = await fetch(BASE + path, {
        ...init,
        headers: { 'x-access-token': key, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
        signal: AbortSignal.timeout(45000),
      });
    } catch (err) {
      console.error('mangools: request failed', path.split('?')[0], String(err));
      return null;
    }
    if (res.status === 429) { await sleep(5000 * (attempt + 1)); continue; }
    if (!res.ok) { console.error('mangools: non-2xx', path.split('?')[0], res.status); return null; }
    return await res.json().catch(() => null);
  }
  return null;
}

interface Kw { search: string; monthly_searches: number | null; difficulty: number | null }
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null);

// Monthly searches and difficulty for one search, then related searches.
async function keywordFacts(search: string, locationId: number): Promise<{ main: Kw; related: Kw[] } | null> {
  const imp = (await mangools('/kwfinder/keyword-imports', {
    method: 'POST',
    body: JSON.stringify({ keywords: [search], location_id: locationId, language_id: 0 }),
  })) as { keywords?: Record<string, unknown>[] } | null;
  if (!imp) return null;
  const row = imp?.keywords?.find((k) => normalizeSearch(String(k.kw ?? '')) === normalizeSearch(search)) ?? imp?.keywords?.[0];
  const main: Kw = { search, monthly_searches: num(row?.sv), difficulty: num(row?.seo ?? row?.kd) };
  const rel = (await mangools(`/kwfinder/related-keywords?kw=${encodeURIComponent(search)}&location_id=${locationId}&language_id=0`)) as
    | { keywords?: Record<string, unknown>[] } | null;
  const related = (rel?.keywords ?? [])
    .map((k) => ({ search: String(k.kw ?? ''), monthly_searches: num(k.sv), difficulty: num(k.seo ?? k.kd) }))
    .filter((k) => k.search && normalizeSearch(k.search) !== normalizeSearch(search))
    .slice(0, 40);
  return { main, related };
}

async function topTen(search: string, locationId: number): Promise<string[] | null> {
  const data = (await mangools(`/serpchecker/serps?kw=${encodeURIComponent(search)}&location_id=${locationId}&platform_id=1`)) as
    | { items?: Record<string, unknown>[] } | null;
  if (!data?.items) return null;
  return data.items.filter((i) => i.type === 'ORGANIC' && typeof i.url === 'string').map((i) => String(i.url)).slice(0, 10);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Missing Authorization header' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await caller.auth.getUser();
  if (!user) return json({ error: 'Not signed in' }, 401);
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: me } = await admin.from('admin_users').select('role, status').eq('id', user.id).maybeSingle();
  if (!me || me.status !== 'active' || !['owner', 'agency'].includes(me.role)) {
    return json({ error: 'Only the practice owner can create pages.' }, 403);
  }

  let body: { search?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'Invalid request body' }, 400); }
  const search = typeof body.search === 'string' ? body.search.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  if (searchWordsCount(search) < 2) return json({ error: 'Type what someone would search, like "grief counseling louisville".' }, 400);
  const norm = normalizeSearch(search);

  // A check from the last 30 days is reused (no Mangools cost).
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data: cached } = await admin.from('page_target_checks').select('*').eq('search_norm', norm).gte('checked_at', since)
    .order('checked_at', { ascending: false }).limit(1).maybeSingle();

  const { data: rawPages } = await admin.from('pages').select('id, title, slug, focus_keyword, status, page_type')
    .neq('status', 'archived').neq('page_type', 'Blog Post');
  const pages = (rawPages ?? []).filter((p) => p.focus_keyword) as TargetPage[];

  // The practice's own Mangools location and city. If this can't be read, stop:
  // falling back to the whole US gives national numbers and skips the city rule.
  const { data: biz, error: bizErr } = await admin.from('business').select('mangools_location_id, address_locality').limit(1).maybeSingle();
  if (bizErr || !biz) { console.error('business read failed', bizErr?.code); return json({ error: 'Could not read your practice settings. Try again.' }, 500); }
  const locationId = Number(biz.mangools_location_id) || US;
  const place = placeWords(biz.address_locality);

  // Pages may have changed since the cached check; recompute the meaning
  // match (free) and reuse only the Mangools numbers.
  const same = sameMeaning(search, pages, place);
  // A pass with no numbers and no Google comparison may be from a day Mangools
  // was down (before 12/26/2026 those were saved), so it is checked again.
  const hollow = cached && cached.result === 'ok' && cached.monthly_searches === null && cached.shared_results === null;
  if (cached && !hollow && !(same.length && cached.result !== 'collision')) {
    return json(shape(cached, pages, true));
  }

  const cap = Number(Deno.env.get('PAGE_CHECK_DAILY_CAP') ?? '20') || 20;
  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
  const { count } = await admin.from('page_target_checks').select('id', { count: 'exact', head: true })
    .eq('checked_by', user.id).gte('checked_at', dayStart.toISOString());
  if ((count ?? 0) >= cap) return json({ error: 'daily_limit', checked_today: count }, 429);

  const facts = await keywordFacts(search, locationId);
  const mine = facts ? await topTen(search, locationId) : null;
  if (!facts || !mine) return json({ error: 'search_data_down' }, 503);
  const { main, related } = facts;
  let result: 'ok' | 'low_demand' | 'collision' | 'overlap' = 'ok';
  let conflict: TargetPage | null = null;
  let shared: number | null = null;

  if (same.length) {
    // Same words: a collision, unless Google clearly keeps them apart.
    result = 'collision';
    conflict = same[0];
    const theirs = await topTen(same[0].focus_keyword!, locationId);
    if (theirs) {
      shared = sharedResults(mine, theirs);
      if (shared < SHARED_LIMIT) { result = 'ok'; conflict = null; }
    }
  }
  if (result === 'ok') {
    for (const p of lookAlike(search, pages, place).slice(0, 3)) {
      const theirs = await topTen(p.focus_keyword!, locationId);
      if (!theirs) return json({ error: 'search_data_down' }, 503);
      const n = sharedResults(mine, theirs);
      if (n >= SHARED_LIMIT) { result = 'overlap'; conflict = p; shared = n; break; }
    }
  }
  if (result === 'ok' && main.monthly_searches !== null && main.monthly_searches < LOW_DEMAND) result = 'low_demand';

  // Narrower searches that don't collide with any page (by meaning).
  const taken = pages.map((p) => core(p.focus_keyword, place));
  const free = related.filter((r) => {
    const c = core(r.search, place);
    return !taken.some((t) => t.size === c.size && [...t].every((x) => c.has(x))) && (r.monthly_searches ?? 0) >= LOW_DEMAND;
  });
  const narrower = free.filter((r) => core(r.search, place).size > core(search, place).size);
  const suggestions = (narrower.length >= 3 ? narrower : free)
    .sort((a, b) => (b.monthly_searches ?? 0) - (a.monthly_searches ?? 0)).slice(0, 3);

  const row = {
    search, search_norm: norm, monthly_searches: main.monthly_searches, difficulty: main.difficulty, result,
    conflict_page_id: conflict?.id ?? null, conflict_search: conflict?.focus_keyword ?? null, shared_results: shared,
    related: related.slice(0, 12), suggestions, checked_by: user.id,
  };
  const { data: saved, error } = await admin.from('page_target_checks').insert(row).select('*').single();
  if (error) { console.error('page_target_checks insert failed', error.code); return json({ error: 'Could not save the check. Try again.' }, 500); }
  return json(shape(saved, pages, false));
});

function searchWordsCount(s: string) { return (s.match(/[a-z0-9]+/gi) ?? []).length; }

function shape(r: Record<string, unknown>, pages: TargetPage[], cached: boolean) {
  const page = pages.find((p) => p.id === r.conflict_page_id);
  return {
    result: r.result,
    search: r.search,
    monthly_searches: r.monthly_searches,
    difficulty: r.difficulty,
    conflict: page ? { page_id: page.id, title: page.title, slug: page.slug, search: r.conflict_search } : null,
    shared_results: r.shared_results,
    related: r.related ?? [],
    suggestions: r.suggestions ?? [],
    cached,
  };
}
