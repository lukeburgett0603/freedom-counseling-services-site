// Builds the facts the marketing step library reads (marketingSteps.ts)
// from the practice's records. Shared by Today and the Marketing plan page
// so the two always agree. (2026-12-06, next-marketing-step phases 1-2.)
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminUser } from './adminAuth';
import { fetchRankHistory } from './seoInsights';
import { targetCaseload, type CounselorCaseload } from './caseload';
import { CUSTOM_STEP_COLUMNS, type CustomStepRow, type ServicePlan, type StepFacts, type StepStatusRow } from './marketingSteps';

const DAY = 86_400_000;

/** Local calendar day, YYYY-MM-DD. */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type StepCounselor = { id: string; title: string; images: { headshot?: { url?: string } } | null; session_rate_usd: number | null };
export type StepLead = { status: string | null; next_step: string | null; follow_up_date: string | null; lead_source: string | null; scheduled_at: string | null; created_at: string };
export type RankRow = { target_keyword_id: string; position: number | null; checked_at: string };

/** Per search: the newest check and the one before it (newest first). */
export function rankChecks(rows: RankRow[], activeIds: Set<string>): Map<string, { position: number | null; day: string }[]> {
  const checks = new Map<string, { position: number | null; day: string }[]>();
  for (const r of rows) {
    if (!activeIds.has(r.target_keyword_id)) continue;
    const list = checks.get(r.target_keyword_id) ?? [];
    const day = r.checked_at.slice(0, 10);
    if (list.length < 2 && !list.some((x) => x.day === day)) list.push({ position: r.position, day });
    checks.set(r.target_keyword_id, list);
  }
  return checks;
}

export type StepInput = {
  isCounselor: boolean;
  counselors: StepCounselor[]; // already limited to the login's scope
  caseloads: CounselorCaseload[];
  activePartners: number;
  business: { lead_auto_reply_enabled?: boolean | null; google_maps_url?: string | null; service_plan?: string | null } | null;
  lastReviewLog: string | null;
  articles: { id: string; title: string; status: string; due_date: string | null; priority: string | null; created_at: string }[];
  links: { id: string; name: string; next_step_date: string | null; created_at: string }[];
  kwNames: Map<string, string>;
  rankRows: RankRow[];
  leads: StepLead[];
};

export function buildStepFacts(i: StepInput): StepFacts {
  const prio: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const articles = [...i.articles].sort(
    (a, b) =>
      (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
      (a.status === 'assigned' ? 0 : 1) - (b.status === 'assigned' ? 0 : 1) ||
      (prio[a.priority ?? 'medium'] ?? 1) - (prio[b.priority ?? 'medium'] ?? 1) ||
      a.created_at.localeCompare(b.created_at)
  );
  const links = [...i.links].sort((a, b) => (a.next_step_date ?? '9999').localeCompare(b.next_step_date ?? '9999') || a.created_at.localeCompare(b.created_at));
  const checks = rankChecks(i.rankRows, new Set(i.kwNames.keys()));
  const droppedSearches = [...checks]
    .filter(([, l]) => l.length === 2 && l[1].position != null && l[1].position <= 10 && (l[0].position == null || l[0].position > 10))
    .map(([id, l]) => ({ id, keyword: i.kwNames.get(id) ?? 'A tracked search', was: l[1].position!, now: l[0].position, checkedOn: l[0].day }))
    .sort((a, b) => a.was - b.was);
  const quarterAgoIso = new Date(Date.now() - 90 * DAY).toISOString();
  return {
    today: localDay(),
    isCounselor: i.isCounselor,
    counselors: i.counselors.map((c) => {
      const cl = i.caseloads.find((x) => x.counselor_page_id === c.id);
      return {
        id: c.id,
        name: c.title.split(',')[0].split(/\s+/)[0],
        hasHeadshot: Boolean(c.images?.headshot?.url),
        hasRate: c.session_rate_usd != null,
        caseloadSet: Boolean(cl && targetCaseload(cl.weekly_client_target, cl.full_caseload)),
      };
    }),
    activePartners: i.activePartners,
    autoReplyOn: Boolean(i.business?.lead_auto_reply_enabled),
    googleMapsUrlSet: Boolean(i.business?.google_maps_url?.trim()),
    lastReviewLog: i.lastReviewLog,
    nextArticle: articles[0] ? { id: articles[0].id, title: articles[0].title, status: articles[0].status, due: articles[0].due_date } : null,
    nextLink: links[0] ? { id: links[0].id, name: links[0].name, due: links[0].next_step_date } : null,
    droppedSearches,
    openWithoutNextStep: i.leads.filter((l) => l.status === 'contacted' && !l.next_step?.trim() && !l.follow_up_date).length,
    clientsMissingSource: i.leads.filter((l) => l.status === 'scheduled' && !l.lead_source && (l.scheduled_at ?? l.created_at) >= quarterAgoIso).length,
    servicePlan: (i.business?.service_plan === 'done_for_you' ? 'done_for_you' : 'self_guided') as ServicePlan,
  };
}

// Queries for the step library on their own (the Marketing plan page; Today
// already loads most of this for its other cards and calls buildStepFacts).
export const STEP_STATUS_COLUMNS = 'step_key, status, snoozed_until, done_at, counselor_page_id';
export const ARTICLE_COLUMNS = 'id, title, status, due_date, priority, created_at';
export const LINK_COLUMNS = 'id, name, next_step_date, created_at';
export const BUSINESS_STEP_COLUMNS = 'lead_auto_reply_enabled, google_maps_url, service_plan';

/** Custom steps (0097). RLS decides what each login sees (agency: all, incl. proposals). */
export async function loadCustomSteps(supabase: SupabaseClient): Promise<CustomStepRow[]> {
  const { data, error } = await supabase.from('marketing_custom_steps').select(CUSTOM_STEP_COLUMNS).neq('status', 'archived').order('created_at').limit(500);
  if (error) console.warn('custom steps: not loaded', error.message);
  return (data ?? []) as CustomStepRow[];
}

export async function loadStepFacts(
  supabase: SupabaseClient,
  user: AdminUser
): Promise<{ facts: StepFacts; status: Map<string, StepStatusRow>; custom: CustomStepRow[] }> {
  const isCounselor = user.role === 'staff' && !!user.linked_counselor_page_id;
  const isFull = user.role === 'owner' || user.role === 'agency';
  const none = Promise.resolve({ data: [] as unknown[] });
  let counselorQ = supabase.from('pages').select('id, title, images, session_rate_usd').eq('page_type', 'Counselor Profile').neq('status', 'archived').order('title');
  let caseQ = supabase.from('counselor_caseload').select('*');
  let leadsQ = supabase.from('leads').select('status, next_step, follow_up_date, lead_source, scheduled_at, created_at, archived_at').is('lead_magnet_id', null).in('status', ['contacted', 'scheduled']);
  if (isCounselor) {
    counselorQ = counselorQ.eq('id', user.linked_counselor_page_id!);
    caseQ = caseQ.eq('counselor_page_id', user.linked_counselor_page_id!);
    leadsQ = leadsQ.eq('assigned_counselor_page_id', user.linked_counselor_page_id!);
  }
  const [statusRes, counselorRes, caseRes, partnerRes, bizRes, reviewRes, articleRes, linkRes, kwRes, rankRows, leadsRes, custom] = await Promise.all([
    supabase.from('marketing_step_status').select(STEP_STATUS_COLUMNS).limit(5000),
    counselorQ,
    caseQ,
    isFull ? supabase.from('referral_partners').select('id', { count: 'exact', head: true }).eq('status', 'active').is('archived_at', null) : Promise.resolve({ count: 0 }),
    // Counselors read the business row too (public), for the plan.
    supabase.from('business').select(BUSINESS_STEP_COLUMNS).single(),
    isFull ? supabase.from('review_snapshots').select('recorded_on').order('recorded_on', { ascending: false }).limit(1) : none,
    isFull ? supabase.from('content_plan_items').select(ARTICLE_COLUMNS).in('status', ['idea', 'assigned']).limit(200) : none,
    isFull ? supabase.from('link_opportunities').select(LINK_COLUMNS).in('status', ['todo', 'in_progress']).eq('owner_party', 'practice').limit(200) : none,
    isFull ? supabase.from('target_keywords').select('id, keyword').eq('status', 'active') : none,
    isFull ? fetchRankHistory<RankRow>(supabase, 8, 'target_keyword_id, position, checked_at').catch(() => [] as RankRow[]) : Promise.resolve([] as RankRow[]),
    leadsQ,
    loadCustomSteps(supabase),
  ]);
  const facts = buildStepFacts({
    isCounselor,
    counselors: (counselorRes.data ?? []) as StepCounselor[],
    caseloads: (caseRes.data ?? []) as CounselorCaseload[],
    activePartners: (partnerRes as { count?: number | null }).count ?? 0,
    business: (bizRes as { data: StepInput['business'] }).data,
    lastReviewLog: ((reviewRes.data ?? []) as { recorded_on: string }[])[0]?.recorded_on ?? null,
    articles: (articleRes.data ?? []) as StepInput['articles'],
    links: (linkRes.data ?? []) as StepInput['links'],
    kwNames: new Map(((kwRes.data ?? []) as { id: string; keyword: string }[]).map((k) => [k.id, k.keyword])),
    rankRows,
    leads: ((leadsRes.data ?? []) as (StepLead & { archived_at: string | null })[]).filter((l) => !l.archived_at),
  });
  const status = new Map(((statusRes.data ?? []) as StepStatusRow[]).map((r) => [r.step_key, r]));
  return { facts, status, custom };
}

/** Saves what the practice did with a step (marketing_step_status, 0096). */
export async function saveStepStatus(
  supabase: SupabaseClient,
  user: AdminUser,
  step: { key: string; counselorPageId?: string | null },
  status: 'done' | 'snoozed' | 'not_applicable',
  snoozeDays = 7
): Promise<string | null> {
  const now = new Date();
  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + snoozeDays);
  const { error } = await supabase.from('marketing_step_status').upsert(
    {
      step_key: step.key,
      counselor_page_id: step.counselorPageId ?? null,
      status,
      snoozed_until: status === 'snoozed' ? localDay(until) : null,
      done_at: status === 'done' ? now.toISOString() : null,
      done_by: status === 'done' ? user.id : null,
      updated_at: now.toISOString(),
    },
    { onConflict: 'step_key' }
  );
  return error?.message ?? null;
}

/** "Bring it back" / "Undo": forget what was done with a step. */
export async function clearStepStatus(supabase: SupabaseClient, key: string): Promise<string | null> {
  const { error } = await supabase.from('marketing_step_status').delete().eq('step_key', key);
  return error?.message ?? null;
}
