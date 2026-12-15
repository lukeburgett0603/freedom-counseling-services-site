// The Week | Month | Year chart on Inquiry trends (2026-12-15, Freedom's
// request: look back through history). Pure date math, no page access, so
// scripts/test-inquiry-trends.mjs can check it.
//
// Rules:
//   * Counted by when the person reached out; "clients" are the ones from
//     that period who are Scheduled now.
//   * Periods before the practice's first inquiry are "no record" (null),
//     never zero.
//   * A period is only compared with last year when last year's period was
//     fully recorded, and a period still running is compared with the same
//     point last year, never the whole of it.

export type TrendView = 'week' | 'month' | 'year';
export type TrendInquiry = { created_at: string; status: string | null };
export type TrendBucket = {
  label: string; // under the bar
  name: string; // in the table and tooltip
  count: number | null; // null: before the first inquiry, or still to come
  clients: number;
  current: boolean;
  partial: boolean; // recording began partway through
  lastYear: number | null; // same period a year earlier, when comparable
};
export type Trend = {
  buckets: TrendBucket[];
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
  firstDay: Date | null;
};

export const TREND_WEEKS = 10;

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-US', o);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

// `back` is how many screens back: 10 weeks each, or one calendar year each.
// The year view shows every year at once, so it ignores `back`.
export function buildTrend(inquiries: TrendInquiry[], view: TrendView, back: number, now: Date): Trend {
  const rows = inquiries.map((l) => ({ t: new Date(l.created_at).getTime(), client: l.status === 'scheduled' }));
  const first = rows.length ? new Date(rows.reduce((min, r) => Math.min(min, r.t), Infinity)) : null;
  const firstDay = first ? new Date(first.getFullYear(), first.getMonth(), first.getDate()) : null;

  const countIn = (start: Date, end: Date) => {
    let count = 0;
    let clients = 0;
    for (const r of rows) {
      if (r.t < start.getTime() || r.t >= end.getTime()) continue;
      count++;
      if (r.client) clients++;
    }
    return { count, clients };
  };

  const bucket = (start: Date, end: Date, label: string, name: string, compare: boolean): TrendBucket => {
    const recorded = !!firstDay && end > firstDay && start <= now;
    const current = start <= now && now < end;
    const { count, clients } = recorded ? countIn(start, end) : { count: 0, clients: 0 };
    let lastYear: number | null = null;
    const prevStart = new Date(start.getFullYear() - 1, start.getMonth(), start.getDate());
    if (compare && recorded && firstDay && firstDay <= prevStart) {
      const prevEnd = new Date(end.getFullYear() - 1, end.getMonth(), end.getDate());
      const samePoint = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
      lastYear = countIn(prevStart, current && samePoint < prevEnd ? samePoint : prevEnd).count;
    }
    return { label, name, count: recorded ? count : null, clients, current, partial: recorded && !!firstDay && firstDay > start, lastYear };
  };

  if (view === 'week') {
    const last = addDays(monday(now), -back * TREND_WEEKS * 7);
    const starts = Array.from({ length: TREND_WEEKS }, (_, i) => addDays(last, (i - TREND_WEEKS + 1) * 7));
    const buckets = starts.map((s) => {
      const day = fmt(s, { month: 'short', day: 'numeric' });
      const isNow = s <= now && now < addDays(s, 7);
      return bucket(s, addDays(s, 7), isNow ? 'This week' : day, `Week of ${fmt(s, { month: 'short', day: 'numeric', year: 'numeric' })}`, false);
    });
    const from = fmt(starts[0], { month: 'short', day: 'numeric', year: 'numeric' });
    const to = fmt(addDays(last, 6), { month: 'short', day: 'numeric', year: 'numeric' });
    return { buckets, title: back === 0 ? 'Last 10 weeks' : `${from} to ${to}`, canGoBack: !!firstDay && firstDay < starts[0], canGoForward: back > 0, firstDay };
  }

  if (view === 'month') {
    const year = now.getFullYear() - back;
    const buckets = Array.from({ length: 12 }, (_, m) => {
      const s = new Date(year, m, 1);
      return bucket(s, new Date(year, m + 1, 1), fmt(s, { month: 'short' }), fmt(s, { month: 'long', year: 'numeric' }), true);
    });
    return { buckets, title: String(year), canGoBack: !!firstDay && firstDay < new Date(year, 0, 1), canGoForward: back > 0, firstDay };
  }

  const startYear = firstDay ? firstDay.getFullYear() : now.getFullYear();
  const buckets = [];
  for (let y = startYear; y <= now.getFullYear(); y++) {
    const label = y === now.getFullYear() ? `${y} so far` : String(y);
    buckets.push(bucket(new Date(y, 0, 1), new Date(y + 1, 0, 1), label, label, true));
  }
  return { buckets, title: 'Every year', canGoBack: false, canGoForward: false, firstDay };
}
