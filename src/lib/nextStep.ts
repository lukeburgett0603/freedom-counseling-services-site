// What to do next, worked out once for every admin screen that shows it.
// Today's card and the Fill Plan on Caseload both call pickNext(), so they
// can't disagree (Luke, 2026-12-17). The rules are in
// supabase/functions/_shared/marketingSteps.ts; this file loads the data and
// adds the people items (inquiries and partners), which the email leaves out.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminUser } from './adminAuth';
import { listInquiries } from './inquiries';
import { fetchRankHistory } from './seoInsights';
import { ALMOST_FULL_THRESHOLD, type CounselorCaseload } from './caseload';
import { buildFillPlan, caseloadTotals, loadFillPlanData, type FillPlan, type FillPlanData } from './fillPlan';
import { partnerHealth, type PartnerHealthRow } from './referralPartners';
import { touchesInSeason, seasonalKey, touchAppliesTo, daysLeft } from './seasonalTouches';
import {
  applyPlan,
  customCandidates,
  forOwner,
  libraryCandidates,
  planMonth,
  rankSteps,
  MOVE_HOWTO,
  type Candidate,
  type CustomStepRow,
  type PlanAction,
  type StepFacts,
  type StepStatusRow,
  type Tier,
} from './marketingSteps';
import { buildStepFacts, localDay, loadCustomSteps, loadStepInquiryCounts, STEP_STATUS_COLUMNS, ARTICLE_COLUMNS, LINK_COLUMNS, PAGE_GUIDE_COLUMNS, type RankRow, type StepPageGuide, type StepInput } from './stepFacts';

export type Lead = {
  id: string;
  name: string | null;
  created_at: string;
  status: string | null;
  scheduled_at: string | null;
  first_contacted_at: string | null;
  follow_up_date: string | null;
  archived_at: string | null;
  lead_magnet_id: string | null;
  lead_source: string | null;
  assigned_counselor_page_id: string | null;
  source_page: string | null;
  next_step: string | null;
  check_back_date: string | null;
};
export type Counselor = { id: string; title: string; availability_status: string | null; images: { headshot?: { url?: string } } | null; session_rate_usd: number | null };
export type Partner = { id: string; name: string; next_follow_up: string | null; status: string; archived_at: string | null; priority: string | null; created_at: string; email: string | null; category: string };

export const MANUAL_SOURCE = 'Manually added';
const DAY = 86_400_000;

/** A person to act on today. `check`: Today can mark it done (which status it sets). Links are admin paths. */
export type Move = { id: string; leadId?: string; title: string; sub: string; tag: string; warn?: boolean; check?: 'contacted' | 'scheduled'; link?: string; linkText?: string; icon?: 'partner' | 'profile' };

export type TodayData = {
  user: AdminUser;
  isCounselor: boolean;
  leads: Lead[];
  counselors: Counselor[];
  me: Counselor | null;
  caseloads: CounselorCaseload[];
  partners: Partner[];
  partnerHealthRows: PartnerHealthRow[];
  availabilityCadence: string;
  availabilitySent: { partner_id: string; occurred_on: string }[];
  partnersWithContactEmail: Set<string>;
  seasonalDone: { partner_id: string; seasonal_key: string }[];
  practice: string;
  kwNames: Map<string, string>;
  rankRows: RankRow[];
  stepInput: Omit<StepInput, 'caseloads'>;
  stepStatus: Map<string, StepStatusRow>;
  customSteps: CustomStepRow[];
  fill: FillPlanData | null;
};

/** Everything Today and the Fill Plan's next step read. Null: inquiries didn't load. Owners, agency and linked counselors only. */
export async function loadToday(db: SupabaseClient, user: AdminUser): Promise<TodayData | null> {
  const isCounselor = user.role === 'staff' && !!user.linked_counselor_page_id;
  const isFull = user.role === 'owner' || user.role === 'agency';
  // next_step and check_back_date come from migration 0081.
  const leadCols = 'id, name, created_at, status, scheduled_at, first_contacted_at, follow_up_date, archived_at, lead_magnet_id, lead_source, assigned_counselor_page_id, source_page, next_step, check_back_date';
  const leadsQuery = listInquiries({ columns: leadCols, requestsOnly: true, counselorPageId: isCounselor ? user.linked_counselor_page_id! : null });
  let caseQuery = db.from('counselor_caseload').select('*');
  if (isCounselor) {
    caseQuery = caseQuery.eq('counselor_page_id', user.linked_counselor_page_id!);
  }
  const seasonKeys = touchesInSeason().map((t) => seasonalKey(t));
  const inquiryCountsP = loadStepInquiryCounts(db, isCounselor ? user.linked_counselor_page_id! : null);
  const fillP = loadFillPlanData(db, isCounselor ? user.linked_counselor_page_id! : null);
  const [leadsRes, counselorsRes, caseRes, partnersRes, kwRes, rankRes, bizRes, healthRes, availRes, contactsRes, seasonRes, stepRes, reviewRes, articleRes, linkRes, guideRes, customSteps] = await Promise.all([
    leadsQuery,
    db.from('pages').select('id, title, availability_status, images, session_rate_usd').eq('page_type', 'Counselor Profile').neq('status', 'archived').order('title'),
    caseQuery,
    // Counselors get the partners they own (RLS, migration 0090).
    isFull || isCounselor ? db.from('referral_partners').select('id, name, next_follow_up, status, archived_at, priority, created_at, email, category') : Promise.resolve({ data: [] }),
    isFull ? db.from('target_keywords').select('id, keyword').eq('status', 'active') : Promise.resolve({ data: [] }),
    // Latest check only (plus a week, for a search the newest run missed).
    isFull ? fetchRankHistory(db, 8, 'target_keyword_id, position, checked_at').then((data) => ({ data }), () => ({ data: [] })) : Promise.resolve({ data: [] }),
    db.from('business').select('display_name, availability_update_cadence, lead_auto_reply_enabled, google_maps_url, service_plan, site_mode, connected_site_check').single(),
    // Rhythm and going cold (0083).
    isFull || isCounselor ? db.from('referral_partner_health').select('*') : Promise.resolve({ data: [] }),
    // Availability updates sent in the last quarter (0087), one row each.
    isFull
      ? db
          .from('referral_partner_activities')
          .select('partner_id, occurred_on')
          .eq('activity_type', 'email')
          .eq('detail->>template', 'availability_update')
          .gte('occurred_on', new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10))
          .limit(2000)
      : Promise.resolve({ data: [] }),
    // Other contacts with an email (0089): a partner is reachable through any of them.
    isFull ? db.from('referral_partner_contacts').select('partner_id').not('email', 'is', null).limit(5000) : Promise.resolve({ data: [] }),
    // Seasonal touches already done this season (0091).
    (isFull || isCounselor) && seasonKeys.length
      ? db.from('referral_partner_activities').select('partner_id, seasonal_key').in('seasonal_key', seasonKeys).limit(5000)
      : Promise.resolve({ data: [] }),
    // "Your next marketing step" (0096): what was done, snoozed or skipped.
    db.from('marketing_step_status').select(STEP_STATUS_COLUMNS).limit(5000),
    isFull ? db.from('review_snapshots').select('recorded_on').order('recorded_on', { ascending: false }).limit(1) : Promise.resolve({ data: [] }),
    isFull ? db.from('content_plan_items').select(ARTICLE_COLUMNS).in('status', ['idea', 'assigned']).limit(200) : Promise.resolve({ data: [] }),
    isFull
      ? db.from('link_opportunities').select(LINK_COLUMNS).in('status', ['todo', 'in_progress']).eq('owner_party', 'practice').limit(200)
      : Promise.resolve({ data: [] }),
    // Pages that slipped on Google, each with its guide ready (0112).
    isFull ? db.from('page_guides').select(PAGE_GUIDE_COLUMNS).eq('status', 'ready').order('created_at').limit(20) : Promise.resolve({ data: [] }),
    // Steps the agency or the assistant filed (0097).
    loadCustomSteps(db),
  ]);
  if ('error' in leadsRes && leadsRes.error) return null;
  const allCounselors = (counselorsRes.data ?? []) as Counselor[];
  const me = isCounselor ? allCounselors.find((c) => c.id === user.linked_counselor_page_id) ?? null : null;
  const partners = ((partnersRes.data ?? []) as Partner[]).filter((p) => !p.archived_at);
  const biz = bizRes.data as ({ display_name?: string; availability_update_cadence?: string } & NonNullable<StepInput['business']>) | null;
  const kwNames = new Map(((kwRes.data ?? []) as { id: string; keyword: string }[]).map((k) => [k.id, k.keyword]));
  const rankRows = (rankRes.data ?? []) as RankRow[];
  return {
    user,
    isCounselor,
    leads: ((leadsRes.data ?? []) as Lead[]).filter((l) => !l.archived_at),
    counselors: allCounselors,
    me,
    caseloads: (caseRes.data ?? []) as CounselorCaseload[],
    partners,
    partnerHealthRows: (healthRes.data ?? []) as PartnerHealthRow[],
    availabilityCadence: biz?.availability_update_cadence ?? 'monthly',
    availabilitySent: (availRes.data ?? []) as TodayData['availabilitySent'],
    partnersWithContactEmail: new Set(((contactsRes.data ?? []) as { partner_id: string }[]).map((c) => c.partner_id)),
    seasonalDone: (seasonRes.data ?? []) as TodayData['seasonalDone'],
    practice: biz?.display_name ?? 'Your practice',
    kwNames,
    rankRows,
    stepInput: {
      isCounselor,
      counselors: isCounselor ? (me ? [me] : []) : allCounselors,
      partnerCount: partners.filter((p) => p.status !== 'inactive').length,
      business: biz,
      lastReviewLog: ((reviewRes.data ?? []) as { recorded_on: string }[])[0]?.recorded_on ?? null,
      articles: (articleRes.data ?? []) as StepInput['articles'],
      links: (linkRes.data ?? []) as StepInput['links'],
      pageGuides: (guideRes.data ?? []) as unknown as StepPageGuide[],
      inquiryCounts: await inquiryCountsP,
    },
    stepStatus: new Map(((stepRes.data ?? []) as StepStatusRow[]).map((r) => [r.step_key, r])),
    customSteps,
    fill: await fillP,
  };
}

function hoursAgo(iso: string): string {
  const h = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  return h < 1 ? 'less than an hour' : h < 48 ? `${Math.round(h)} hrs` : `${Math.round(h / 24)} days`;
}

/** People to act on today, most pressing kinds first. */
function buildMoves(d: TodayData, today: string): Move[] {
  const { isCounselor, leads, counselors, caseloads, partners, partnerHealthRows, availabilityCadence, availabilitySent, partnersWithContactEmail, seasonalDone, me } = d;
  const waiting = leads.filter((l) => l.status === 'new').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const { current: cur, full } = caseloadTotals(caseloads, counselors.map((c) => c.id));
  const moves: Move[] = [];
  const nameOf = (l: Lead) => l.name?.trim() || 'Someone';
  const counselorName = (id: string | null) => counselors.find((c) => c.id === id)?.title.split(',')[0] ?? null;
  const crm = '/admin/crm';
  for (const l of waiting.slice(0, 3)) {
    const assigned = !isCounselor ? counselorName(l.assigned_counselor_page_id) : null;
    moves.push({
      id: `w-${l.id}`,
      leadId: l.id,
      title: `Reply to ${nameOf(l)}`,
      sub: `Waiting ${hoursAgo(l.created_at)}${assigned ? ` · for ${assigned}` : !isCounselor ? ' · not assigned yet' : ''}. Check it off once you've reached out.`,
      tag: 'Get booked',
      warn: true,
      check: 'contacted',
      link: `${crm}?lead=${l.id}`,
      linkText: 'Open',
    });
  }
  for (const l of leads.filter((x) => x.status === 'contacted').sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 2)) {
    moves.push({
      id: `s-${l.id}`,
      leadId: l.id,
      title: `Book ${nameOf(l)}'s first session`,
      sub: l.follow_up_date
          ? 'Contacted. Check it off when the first session is on the calendar.'
          : 'Contacted, with no reminder set. Open it and pick a day.',
      tag: 'Get booked',
      link: `${crm}?lead=${l.id}`,
      linkText: 'Open',
      check: 'scheduled',
    });
  }
  // Local calendar day (was UTC, which flipped to tomorrow in the evening).
  for (const l of leads.filter((x) => x.follow_up_date && x.follow_up_date <= today && !['scheduled', 'referred', 'withdrawn', 'new'].includes(x.status ?? '')).slice(0, 2)) {
    if (moves.some((m) => m.id.endsWith(l.id))) continue;
    moves.push({ id: `f-${l.id}`, title: `Follow up with ${nameOf(l)}`, sub: (l.follow_up_date! < today ? `Follow-up was due ${new Date(l.follow_up_date! + 'T12:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}` : 'Follow-up due today'), tag: 'Get booked', link: `${crm}?lead=${l.id}`, linkText: 'Open' });
  }
  // Withdrawn inquiries with a check-back date that has arrived (0081).
  for (const l of leads.filter((x) => x.status === 'withdrawn' && x.check_back_date && x.check_back_date <= today).slice(0, 2)) {
    moves.push({ id: `c-${l.id}`, title: `Check back with ${nameOf(l)}`, sub: 'They weren\'t ready before. You set a reminder to check back today.', tag: 'Get booked', link: `${crm}?lead=${l.id}`, linkText: 'Open' });
  }
  for (const p of partners.filter((x) => x.status !== 'inactive' && x.next_follow_up && x.next_follow_up <= today).sort((a, b) => a.next_follow_up!.localeCompare(b.next_follow_up!)).slice(0, 2)) {
    moves.push({ id: `p-${p.id}`, title: `Follow up with ${p.name}`, sub: p.next_follow_up! < today ? 'Referral partner follow-up is overdue' : 'Referral partner follow-up due today', tag: 'Get referred', icon: 'partner', link: `/admin/referral-partners?partner=${p.id}`, linkText: 'Open' });
  }
  // Active partners who need a touch (0083): stopped referring first, then
  // going cold, then due. Left out when the partner already has a
  // follow-up date set (that has its own move above).
  {
    const health = new Map(partnerHealthRows.map((r) => [r.partner_id, r]));
    const scored = partners
      .filter((p) => p.status === 'active' && !(p.next_follow_up && p.next_follow_up >= today) && !moves.some((m) => m.id === `p-${p.id}`))
      .map((p) => ({ p, h: partnerHealth(p, health.get(p.id)) }))
      .filter(({ h }) => h.stoppedReferring || h.state === 'cold' || h.state === 'due')
      .sort((a, b) => (a.h.stoppedReferring ? 0 : a.h.state === 'cold' ? 1 : 2) - (b.h.stoppedReferring ? 0 : b.h.state === 'cold' ? 1 : 2));
    for (const { p, h } of scored.slice(0, 2)) {
      const sub = h.stoppedReferring
        ? `No referral in ${h.stoppedReferring.daysSince} days, though they usually send one every ${h.stoppedReferring.usualGap}. A check-in or thank-you can help.`
        : h.daysSinceContact === null
          ? 'Active partner with no contact logged yet.'
          : h.state === 'cold'
            ? `Going cold: no contact in ${h.daysSinceContact} days.`
            : `Due for a touch: last contact ${h.daysSinceContact} days ago.`;
      moves.push({ id: `r-${p.id}`, title: `Reach out to ${p.name}`, sub, tag: 'Get referred', warn: Boolean(h.stoppedReferring) || h.state === 'cold', icon: 'partner', link: `/admin/referral-partners?partner=${p.id}`, linkText: 'Open' });
    }
  }
  // Availability update (0087): active partners with an email address who
  // haven't had one this month (or quarter).
  // Seasonal touches (0091): one item per touch in season with partners
  // still to do (a counselor's count covers their own partners).
  for (const t of touchesInSeason()) {
    const key = seasonalKey(t);
    const pool = partners.filter((p) => p.status === 'active' && touchAppliesTo(t, p.category));
    const done = new Set(seasonalDone.filter((d) => d.seasonal_key === key).map((d) => d.partner_id));
    const pending = pool.filter((p) => !done.has(p.id)).length;
    if (!pending) continue;
    const left = daysLeft(t);
    moves.push({
      id: `season-${t.key}`,
      title: `${t.title}: ${pending} partner${pending === 1 ? '' : 's'} to go`,
      sub: `${left === 0 ? 'Last day' : `${left} day${left === 1 ? '' : 's'} left`}. Cards and notes only, never a gift in exchange for referrals.`,
      tag: 'Get referred',
      icon: 'partner',
      link: '/admin/referral-partners#seasonal-card',
      linkText: 'Open',
    });
  }
  // Practice-wide, so owners and the agency only.
  if (!isCounselor && availabilityCadence !== 'off') {
    const windowDays = availabilityCadence === 'quarterly' ? 90 : 30;
    const since = new Date(Date.now() - (windowDays - 1) * 86_400_000).toISOString().slice(0, 10);
    const sent = new Set(availabilitySent.filter((a) => a.occurred_on >= since).map((a) => a.partner_id));
    const reachable = partners.filter((p) => p.status === 'active' && (p.email?.trim() || partnersWithContactEmail.has(p.id)));
    const pending = reachable.filter((p) => !sent.has(p.id));
    if (pending.length) {
      const period = availabilityCadence === 'quarterly' ? 'this quarter' : 'this month';
      moves.push({
        id: 'avail',
        title: `Send ${period}'s availability update`,
        sub: `${pending.length} of ${reachable.length} active partner${reachable.length === 1 ? '' : 's'} haven't heard who has openings ${period}. One click drafts it from your counselors' availability.`,
        tag: 'Get referred',
        icon: 'partner',
        link: '/admin/referral-partners#avail-card',
        linkText: 'Start',
      });
    }
  }
  if (isCounselor && me && full && cur / full >= ALMOST_FULL_THRESHOLD && me.availability_status === 'accepting') {
    moves.push({ id: 'avail', title: 'Update your availability', sub: 'Your caseload is nearly full, but your page still says you\'re accepting new clients.', tag: 'Profile', icon: 'profile', link: '#t-status', linkText: 'Update' });
  }
  // (Setting the caseload is now a foundation step in the library.)
  return moves;
}

function moveToStep(m: Move, d: TodayData): Candidate {
  const { isCounselor, me } = d;
  const p = m.id.split('-')[0];
  const overdue = /overdue|was due/i.test(m.sub);
  const kind = p === 'w' ? 'reply' : p === 's' ? 'book' : p === 'f' || p === 'c' ? 'followup' : p === 'p' || p === 'r' ? 'partner' : p === 'season' ? 'seasonal' : 'availability';
  const tier: Tier = p === 'w' ? 1 : (p === 'f' || p === 'p') && overdue ? 2 : p === 'r' ? (m.warn ? 2 : 5) : 3;
  const counselorAvail = isCounselor && m.id === 'avail';
  return {
    key: `move:${m.id}`,
    step: kind === 'reply' || kind === 'book' || kind === 'followup' ? 'booked' : counselorAvail ? 'chosen' : 'referred',
    tier,
    title: m.title,
    why: m.sub,
    howTo: counselorAvail
      ? ['Pick "Almost full" or "Not accepting right now" under Your availability, below.', 'Your page on the website updates after the next site update.', 'Switch back to accepting when spots open up.']
      : MOVE_HOWTO[kind],
    link: m.link ? { href: m.link, text: m.linkText ?? 'Open' } : undefined,
    counselorPageId: isCounselor ? me?.id ?? null : null,
    done: m.check ? 'action' : 'auto',
    clearHint: kind === 'partner' ? 'Log your contact on their record.' : kind === 'followup' ? 'Update the next step or status on the inquiry.' : undefined,
    canSkip: false,
    score: 3 / Math.sqrt(10),
  };
}

export type NextStep = {
  facts: StepFacts;
  moves: Move[];
  plan: FillPlan | null; // the Fill Plan (null: no caseload set, or 0104 missing)
  actions: PlanAction[]; // its three things this month (owners and agency)
  ranked: Candidate[]; // this login's steps; the first is the next one
  ourRanked: Candidate[]; // Done for You: our side
  agencyView: boolean; // the agency's login, when there's work on our side
  next: Candidate | null;
};

/** The one answer to "what's next?". Pure, so a screen can re-run it after a change. */
export function pickNext(d: TodayData): NextStep {
  const facts = buildStepFacts({ ...d.stepInput, caseloads: d.caseloads });
  const { today } = facts;
  const moves = buildMoves(d, today);
  const pool = [...libraryCandidates(facts), ...customCandidates(d.customSteps, facts)];

  const plan = d.fill ? buildFillPlan({ ...d.fill, ...facts.caseload }) : null;
  let actions: PlanAction[] = [];
  if (plan && !d.isCounselor) {
    const month = `${today.slice(0, 8)}01`;
    const asked = d.leads.filter((l) => l.source_page !== MANUAL_SOURCE && localDay(new Date(l.created_at)) >= month);
    const wait = (l: Lead) => (l.first_contacted_at ? new Date(l.first_contacted_at).getTime() : Date.now()) - new Date(l.created_at).getTime();
    const due = asked.filter((l) => l.first_contacted_at || wait(l) > DAY);
    const r = planMonth({
      plan,
      facts,
      status: d.stepStatus,
      custom: d.customSteps,
      partners: d.partners,
      lastContact: new Map(d.partnerHealthRows.map((h) => [h.partner_id, h.last_contact_on])),
      replies: { asked: asked.length, due: due.length, onTime: due.filter((l) => l.first_contacted_at && wait(l) <= DAY).length, waiting: d.leads.some((l) => l.status === 'new') },
    });
    actions = r.actions;
    if (r.outreach) pool.push(r.outreach);
  }

  // Done for You (0097): steps we do never take the practice's card; they
  // show in "What we're doing". The agency's own login gets our steps.
  const rank = (c: Candidate[]) => applyPlan(rankSteps(c, d.stepStatus, today, facts.band), actions);
  const ourRanked = rank(forOwner(pool, 'agency'));
  const agencyView = d.user.role === 'agency' && ourRanked.length > 0;
  const ranked = agencyView ? ourRanked : rank([...moves.map((m) => moveToStep(m, d)), ...forOwner(pool, 'practice')]);
  return { facts, moves, plan, actions, ranked, ourRanked, agencyView, next: ranked[0] ?? null };
}
