// The Fill Plan (2026-12-17; plan: Counselor Marking Co./fill-plan/plan.md):
// turns open spots into "aim for N inquiries a month", shows today's pace,
// and names the caseload band the step library uses to pick next steps.
//
// ONE copy, shared by the admin (src/lib/fillPlan.ts) and the Monday email.
// Plain TypeScript with no imports. Checks: npm run test:fill
//
// Wording rules: always "aim for", never "you'll get". It's the practice's
// own goal and numbers, not a prediction.

// ---- Full caseload (src/lib/caseload.ts re-exports these) ----
// Caseload is bigger than weekly sessions because some clients come biweekly
// or monthly. Default "full" is the weekly target x 2.0 (Luke, 2026-11-20);
// each counselor can set their own number instead (full_caseload, 0088).
export const CASELOAD_MULTIPLIER = 2;
export const ALMOST_FULL_THRESHOLD = 0.9;
export const ROOM_THRESHOLD = 0.6;

export function targetCaseload(weeklyClientTarget: number | null | undefined, fullCaseload?: number | null): number | null {
  if (fullCaseload && fullCaseload > 0) return fullCaseload;
  if (!weeklyClientTarget || weeklyClientTarget <= 0) return null;
  return Math.round(weeklyClientTarget * CASELOAD_MULTIPLIER);
}

/** How full: plenty of room, filling, nearly full, full. */
export type CaseloadBand = 'open' | 'filling' | 'near' | 'full';
export function caseloadBand(current: number, full: number): CaseloadBand | null {
  if (full <= 0) return null;
  const r = current / full;
  return r >= 1 ? 'full' : r >= ALMOST_FULL_THRESHOLD ? 'near' : r >= ROOM_THRESHOLD ? 'filling' : 'open';
}

export type CaseloadRow = {
  counselor_page_id: string;
  weekly_client_target: number | null;
  current_active_clients?: number | null;
  full_caseload?: number | null;
};
/** Totals over counselors with both a full number and a current count. */
export function caseloadTotals(rows: CaseloadRow[], counselorIds: string[]): { current: number; full: number } {
  const ids = new Set(counselorIds);
  let current = 0;
  let full = 0;
  for (const r of rows) {
    const t = targetCaseload(r.weekly_client_target, r.full_caseload);
    if (!ids.has(r.counselor_page_id) || t === null || r.current_active_clients == null) continue;
    current += r.current_active_clients;
    full += t;
  }
  return { current, full };
}

// ---- The plan ----
export const GOAL_MONTHS = [3, 6, 9, 12];
export const DEFAULT_GOAL_MONTHS = 6;
export const DEFAULT_BOOKING_GUESS = 50; // percent, always labeled as a guess
export const MIN_INQUIRIES = 10; // fewer than this in 90 days: use the guess
const WINDOW_DAYS = 90;
const MONTH_DAYS = 30;

/** Partners to reach out to each month. Starting guesses, to adjust after the pilot. */
export const PARTNER_OUTREACH: Record<CaseloadBand, number> = { open: 6, filling: 4, near: 2, full: 2 };

export type FillPlanInput = {
  current: number;
  full: number;
  goalMonths: number;
  finishAnswer: number | null; // what they told us
  finishes: { recorded: number; trackedDays: number }; // minus button: last 90 days, and days since the first one
  bookingGuess: number | null; // percent
  requests: number; // last 90 days
  newClients: number; // last 90 days
  historyDays: number; // days since the first recorded inquiry (0 = none yet)
};

export type Pace =
  | { kind: 'unknown' } // less than a month of records
  | { kind: 'filling'; months: number } // whole months at the recent pace
  | { kind: 'steady' }
  | { kind: 'shrinking' };

export type FillPlan = {
  band: CaseloadBand;
  open: number; // 0 when full
  goalMonths: number;
  toFill: number; // new clients a month for the open spots
  finishing: number; // a month
  finishingSource: 'recorded' | 'answer' | 'unknown';
  newClientsPerMonth: number; // whole clients to aim for
  bookingRate: number; // 0 to 1
  bookingSource: 'recorded' | 'guess' | 'none-booked';
  inquiriesPerMonth: number; // whole inquiries to aim for
  nowPerMonth: number | null; // inquiries a month lately
  pace: Pace;
};

const ceil = (n: number) => Math.ceil(n - 1e-9);

export function buildFillPlan(i: FillPlanInput): FillPlan | null {
  const band = caseloadBand(i.current, i.full);
  if (!band) return null;
  const open = Math.max(0, i.full - i.current);

  // Recorded finishes take over after three months of use, so a button
  // nobody presses never turns into "no one finishes".
  const recorded = i.finishes.trackedDays >= WINDOW_DAYS && i.finishes.recorded >= 3;
  const finishing = recorded ? i.finishes.recorded / (WINDOW_DAYS / MONTH_DAYS) : i.finishAnswer ?? 0;

  const enough = i.requests >= MIN_INQUIRIES;
  const bookingSource = !enough ? 'guess' : i.newClients > 0 ? 'recorded' : 'none-booked';
  const bookingRate = bookingSource === 'recorded' ? Math.min(1, i.newClients / i.requests) : (i.bookingGuess ?? DEFAULT_BOOKING_GUESS) / 100;

  const toFill = open / i.goalMonths;
  const need = toFill + finishing;

  let nowPerMonth: number | null = null;
  let pace: Pace = { kind: 'unknown' };
  if (i.historyDays >= MONTH_DAYS) {
    const months = Math.min(WINDOW_DAYS, i.historyDays) / MONTH_DAYS;
    nowPerMonth = i.requests / months;
    const net = i.newClients / months - finishing;
    if (Math.abs(net) < 0.5) pace = { kind: 'steady' };
    else if (net < 0) pace = { kind: 'shrinking' };
    else pace = { kind: 'filling', months: ceil(open / net) };
  }

  return {
    band,
    open,
    goalMonths: i.goalMonths,
    toFill,
    finishing,
    finishingSource: recorded ? 'recorded' : i.finishAnswer != null ? 'answer' : 'unknown',
    newClientsPerMonth: ceil(need),
    bookingRate,
    bookingSource,
    inquiriesPerMonth: ceil(need / bookingRate),
    nowPerMonth,
    pace,
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The plan in one sentence. `who`: an owner aims for inquiries, a counselor login for new clients. */
export function planSentence(p: FillPlan, who: 'owner' | 'counselor'): { lead: string; aim: string } {
  const n = who === 'owner' ? p.inquiriesPerMonth : p.newClientsPerMonth;
  const aim = n ? (who === 'owner' ? plural(n, 'inquiry', 'inquiries') : plural(n, 'new client')) + ' a month' : '';
  if (p.open === 0) return { lead: aim ? "You're full. To stay full, aim for" : "You're full.", aim };
  return { lead: `You have ${plural(p.open, 'open spot')}. To fill ${p.open === 1 ? 'it' : 'them'} in ${p.goalMonths} months, aim for`, aim };
}

/** The honest pace line: their recent numbers carried forward, never a promise. */
export function paceSentence(p: FillPlan): string {
  if (p.pace.kind === 'unknown') return "We'll show your pace once there's a month of inquiries to go on.";
  if (p.finishingSource === 'unknown') return 'Answer the question above about clients who finish, and your pace shows here.';
  if (p.open === 0) {
    return p.pace.kind === 'shrinking' ? 'Lately more clients finish than start, so spots will open up.' : "At your recent pace, you're keeping your caseload full.";
  }
  if (p.pace.kind === 'steady') return 'At your recent pace, your caseload is holding steady: about as many clients finish as start.';
  if (p.pace.kind === 'shrinking') return 'At your recent pace, your caseload is shrinking: more clients finish than start.';
  const m = p.pace.months;
  const long = m > 24 ? 'more than two years' : `about ${plural(m, 'month')}`;
  const these = p.open === 1 ? 'this spot' : 'these spots';
  if (m <= p.goalMonths) return `At your recent pace, filling ${these} would take ${long}. That's inside your goal, so keep doing what you're doing.`;
  return `At your recent pace, filling ${these} would take ${long}.`;
}

/** When the goal asks for far more than they get now, say so. */
export function stretchSentence(p: FillPlan): string {
  if (p.open === 0 || !p.nowPerMonth || p.nowPerMonth < 0.5 || p.goalMonths >= 12) return '';
  const x = p.inquiriesPerMonth / p.nowPerMonth;
  if (x < 1.75) return '';
  return `${p.goalMonths} months means ${x < 2.5 ? 'about twice' : `about ${Math.round(x)} times`} the inquiries you get now. If that's too much, choose a longer goal.`;
}

/** Today and the Monday email: where this month stands. */
export function monthLine(p: FillPlan, soFar: number, who: 'owner' | 'counselor'): string {
  const { aim } = planSentence(p, who);
  return aim ? `Aim for ${aim}. You've had ${soFar} so far this month.` : '';
}

// ---- Loading ----
export type FillPlanData = Omit<FillPlanInput, 'current' | 'full'> & { monthRequests: number };

/**
 * Everything but the caseload itself. Null if it can't be loaded (for
 * example, migration 0104 isn't applied yet): the plan just doesn't show.
 * `counselorId`: a counselor login, who gets their own goal and finishes and
 * never the practice's inquiry numbers.
 */
// deno-lint-ignore no-explicit-any
export async function loadFillPlanData(db: any, counselorId: string | null): Promise<FillPlanData | null> {
  const day = (back: number) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
  const daysSince = (d?: string) => (d ? Math.round((Date.parse(day(0)) - Date.parse(d)) / 86_400_000) : 0);
  const since = day(WINDOW_DAYS - 1);
  const monthStart = `${day(0).slice(0, 8)}01`;
  let finishQ = db.from('caseload_finishes').select('finished_on').gte('finished_on', since).limit(1000);
  let firstFinishQ = db.from('caseload_finishes').select('finished_on').order('finished_on').limit(1);
  if (counselorId) {
    finishQ = finishQ.eq('counselor_page_id', counselorId);
    firstFinishQ = firstFinishQ.eq('counselor_page_id', counselorId);
  }
  // dimension '': requests and the clients they became, not free guide downloads.
  const none = Promise.resolve({ data: [], error: null });
  const [planRes, finishRes, firstFinishRes, countRes, firstRes] = await Promise.all([
    db.from('fill_plan').select('goal_months, finish_per_month, booking_guess').eq('scope', counselorId ?? 'practice').maybeSingle(),
    finishQ,
    firstFinishQ,
    counselorId ? none : db.from('inquiry_daily_counts').select('day, metric, value').in('metric', ['requests', 'new_clients']).eq('dimension', '').gte('day', since).limit(1000),
    counselorId ? none : db.from('inquiry_daily_counts').select('day').eq('metric', 'requests').order('day').limit(1),
  ]);
  const failed = [planRes, finishRes, firstFinishRes, countRes, firstRes].find((r) => r.error);
  if (failed) {
    console.warn('fill plan: not loaded', failed.error.message);
    return null;
  }
  const plan = planRes.data as { goal_months: number; finish_per_month: number | string | null; booking_guess: number | null } | null;
  const counts = (countRes.data ?? []) as { day: string; metric: string; value: number }[];
  const sum = (metric: string, from: string) => counts.filter((c) => c.metric === metric && c.day >= from).reduce((n, c) => n + c.value, 0);
  return {
    goalMonths: plan?.goal_months ?? DEFAULT_GOAL_MONTHS,
    finishAnswer: plan?.finish_per_month == null ? null : Number(plan.finish_per_month),
    bookingGuess: plan?.booking_guess ?? null,
    finishes: { recorded: (finishRes.data ?? []).length, trackedDays: daysSince(firstFinishRes.data?.[0]?.finished_on) },
    requests: sum('requests', since),
    newClients: sum('new_clients', since),
    historyDays: daysSince(firstRes.data?.[0]?.day),
    monthRequests: sum('requests', monthStart),
  };
}
