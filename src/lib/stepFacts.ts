// The admin side of the step facts. The builder and the queries live in the
// shared library (supabase/functions/_shared/marketingSteps.ts) so the
// weekly email (send-partner-digest) sees the same step as Today and the
// Marketing plan page. (2026-12-06, next-marketing-step phases 1-4.)
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminUser } from './adminAuth';
import { fetchRankHistory } from './seoInsights';
import { loadStepData, localDay, CUSTOM_STEP_COLUMNS, type CustomStepRow, type RankRow, type StepFacts, type StepStatusRow } from './marketingSteps';

export {
  localDay,
  rankChecks,
  buildStepFacts,
  STEP_STATUS_COLUMNS,
  ARTICLE_COLUMNS,
  LINK_COLUMNS,
  BUSINESS_STEP_COLUMNS,
  type StepCounselor,
  type StepInquiryCounts,
  loadStepInquiryCounts,
  type RankRow,
  type StepInput,
} from './marketingSteps';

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
  const counselorId = user.role === 'staff' && user.linked_counselor_page_id ? user.linked_counselor_page_id : null;
  return loadStepData(supabase, {
    counselorId,
    rankRows: counselorId ? Promise.resolve([]) : fetchRankHistory<RankRow>(supabase, 8, 'target_keyword_id, position, checked_at'),
  });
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
