// "What we found and did" (Monthly report, second tab, Done for You only;
// approved by Luke 01/02/2027, Counselor Marking Co./platform-ux/screens/
// monthly-report/). Turns what the platform already keeps into one month:
// what the checks found, what got done and by whom, and what happened after.
// Pure; tested by scripts/test-month-work.mjs (npm run test:month).
//
// Honesty rules: a drop shows as plainly as a win, a fix is never said to
// have caused a result, and only work with a saved date is listed.
import { weekly, SLIP_PLACES, type RankCheck } from '../../supabase/functions/_shared/searchSlips';
import { PRACTICE_TIME_ZONE, practiceToday, usDate } from './articlePublishing';
import { placeText, type PageGuide } from './pageWork';

export type By = 'us' | 'practice' | null;
export type Tone = '' | 'good' | 'bad' | 'warn';
export interface WorkRow { day: string; title: string; under: string; line: string; tone: Tone; lineSub: string; side: string; waiting?: boolean }
export interface DoneRow extends WorkRow { by: By }

export type GuideRow = PageGuide & {
  created_at: string;
  closed_at: string | null;
  result: 'recovered' | 'still_down' | 'unclear' | null;
  result_positions: { search: string; position: number | null }[] | null;
  fixed_by_role?: string | null;
  pages?: { title: string } | null;
};
export interface ChangeRow { id: string; page_id: string; page_title: string; field_name: string; new_text: string | null; approved_at: string; will_check: boolean }
export interface ReportItem { kind: 'maps' | 'after'; happened_on: string; search: string; was: number | null; now_at: number | null; place: string | null; suggestion_id: string | null }
export interface IdeaRow { title: string; keyword: string | null; search_volume: number | null; offered_by: string | null; status: string; created_at: string }
export interface ArticleRow { title: string; date_published: string | null; author_name: string | null; created_by: string | null }
export interface MonthInput {
  /** YYYY-MM */
  month: string;
  today?: string;
  ranks: (RankCheck & { target_keyword_id: string })[];
  guides: GuideRow[];
  ideas: IdeaRow[];
  /** From well before the month, so a change checked in it is here too. */
  changes: ChangeRow[];
  items: ReportItem[];
  articles: ArticleRow[];
  newPages: { title: string; first_published_at: string }[];
  posts: { posted_at: string; posted_by: string | null }[];
  links: { name: string; live_on: string | null; owner_party: string }[];
  talks: { title: string; talk_date: string | null; place: string | null }[];
  steps: { title: string; done_at: string; done_by: string | null }[];
  /** Login id to role, for who did it. */
  roles: Map<string, string>;
}
export interface MonthWork {
  searches: number;
  checks: number;
  slipped: number;
  found: WorkRow[];
  done: DoneRow[];
  after: WorkRow[];
  checked: { up: number; same: number; down: number; unclear: number };
}

/** The practice's date for a saved time (or a plain date, kept as it is). */
export const dayOf = (v: string): string => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : practiceToday(new Date(v)));
const addDays = (ymd: string, n: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const shiftMonth = (month: string, n: number): string => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
export const monthName = (month: string): string => new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: PRACTICE_TIME_ZONE });

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const byRole = (role: string | null | undefined): By => (role === 'agency' || role === 'assistant' ? 'us' : role === 'owner' || role === 'staff' ? 'practice' : null);
const spot = (n: number | null) => (n === null ? "Not in Google's first 100" : `#${n} on Google`);
const wasSpot = (n: number | null) => (n === null ? "wasn't in the first 100" : `was #${n}`);

export type Move = 'up' | 'same' | 'down';
/** Up or down takes 3 places, the same as a slip: Google moves a place or two every week. */
export function moved(was: number | null, now: number | null): Move {
  const change = (now ?? 101) - (was ?? 101);
  return change <= -SLIP_PLACES ? 'up' : change >= SLIP_PLACES ? 'down' : 'same';
}
const MOVE: Record<Move, { text: string; tone: Tone }> = { up: { text: 'Moved up', tone: 'good' }, same: { text: 'No real change', tone: '' }, down: { text: 'Moved down', tone: 'bad' } };

const FIELD: Record<string, { done: string; after: string }> = {
  meta_title: { done: 'New Google title', after: 'New Google title' },
  meta_description: { done: 'New Google description', after: 'New Google description' },
  h1: { done: 'New headline', after: 'New headline' },
};
const fieldName = (f: string) => FIELD[f]?.done ?? 'New words';
const CHECK_AFTER_DAYS = 28;

/**
 * A week when many searches dipped at once, usually Google, not the pages.
 * Needs 4 searches and 1 in 7 of those compared. Exported for tests.
 */
export function dipWeeks(ranks: MonthInput['ranks'], month: string): WorkRow[] {
  const bySearch = new Map<string, RankCheck[]>();
  for (const r of ranks) bySearch.set(r.target_keyword_id, [...(bySearch.get(r.target_keyword_id) ?? []), r]);
  const weeks = new Map<string, { compared: number; dips: { was: number; next: RankCheck | null }[] }>();
  for (const list of bySearch.values()) {
    const h = weekly(list);
    for (let i = 1; i < h.length; i++) {
      const was = h[i - 1].position;
      // Spots past 30 jump around too much to read, and a missed week isn't one week's move.
      if (was === null || was > 30 || Date.parse(h[i].checked_at) - Date.parse(h[i - 1].checked_at) > 10 * 86_400_000) continue;
      const day = dayOf(h[i].checked_at);
      const w = weeks.get(day) ?? { compared: 0, dips: [] };
      w.compared++;
      if (moved(was, h[i].position) === 'down') w.dips.push({ was, next: h[i + 1] ?? null });
      weeks.set(day, w);
    }
  }
  const rows: WorkRow[] = [];
  for (const [day, w] of weeks) {
    if (!day.startsWith(month) || w.dips.length < 4 || w.dips.length * 7 < w.compared) continue;
    const next = w.dips.map((d) => d.next).filter((n): n is RankCheck => n !== null);
    const back = w.dips.filter((d) => d.next && moved(d.was, d.next.position) !== 'down').length;
    const nextDay = next.length ? dayOf(next[0].checked_at) : null;
    const most = back * 2 > w.dips.length;
    rows.push({
      day,
      title: `${plural(w.dips.length, 'search dipped', 'searches dipped')} in the same week`,
      under: !nextDay ? 'The next weekly check will show if they come back' : most ? `Most were back by ${usDate(nextDay)}` : `${back ? `${back} of ${w.dips.length} were` : 'None were'} back by ${usDate(nextDay)}`,
      line: !nextDay ? 'Too soon to tell' : most ? 'Nothing to fix' : 'Watching these',
      tone: '',
      lineSub: most ? 'Google moves results around most weeks' : 'A page that stays down for 4 weeks gets looked at',
      side: '',
    });
  }
  return rows;
}

export function monthWork(i: MonthInput): MonthWork {
  const today = i.today ?? practiceToday();
  const isIn = (v: string | null | undefined): v is string => !!v && dayOf(v).startsWith(i.month);
  const lastDay = addDays(`${shiftMonth(i.month, 1)}-01`, -1);
  const role = (id: string | null) => byRole(id ? i.roles.get(id) : null);
  const newest = <T extends WorkRow>(rows: T[]) => rows.sort((a, b) => Number(!!a.waiting) - Number(!!b.waiting) || b.day.localeCompare(a.day));
  const pageTitle = (g: GuideRow) => g.pages?.title ?? 'A website page';

  // What we found
  const inMonth = i.ranks.filter((r) => isIn(r.checked_at));
  const slips = i.guides.filter((g) => isIn(g.created_at) && g.searches.length);
  const found: WorkRow[] = slips.map((g) => {
    const s = g.searches[0];
    const p = placeText(s.now, s.usual);
    const closed = g.status === 'closed';
    return {
      day: dayOf(g.created_at), title: `${pageTitle(g)} slipped`, under: `"${s.search}"`,
      line: p.text, tone: p.tone, lineSub: g.down_since ? `Down since ${usDate(g.down_since)}` : '',
      side: g.fixed_at ? `Fixed ${usDate(dayOf(g.fixed_at))}` : closed ? 'Came back by itself' : g.status === 'ready' ? "We're fixing this" : "We're watching this",
    };
  });
  found.push(...dipWeeks(i.ranks, i.month));
  for (const d of i.ideas) {
    if (!d.offered_by || !isIn(d.created_at)) continue;
    found.push({
      day: dayOf(d.created_at), title: `No page for ${d.title}`, under: d.keyword ? `"${d.keyword}"` : '',
      line: d.search_volume ? `About ${d.search_volume.toLocaleString('en-US')} searches a month` : 'People search for this', tone: '', lineSub: d.offered_by,
      side: d.status === 'published' ? 'The page is live' : d.status === 'idea' ? "It's on our list" : "We're writing this",
    });
  }
  for (const m of i.items) {
    if (m.kind !== 'maps' || !isIn(m.happened_on)) continue;
    const better = (m.now_at ?? 101) < (m.was ?? 101);
    found.push({
      day: m.happened_on, title: better ? 'Moved up on Google Maps' : 'Moved down on Google Maps', under: `"${m.search}"`,
      line: m.now_at === null ? `No longer with the map, was #${m.was}` : `#${m.now_at} with the map, ${m.was === null ? "wasn't shown" : `was #${m.was}`}`,
      tone: better ? 'good' : 'bad', lineSub: `Searched from ${m.place}`, side: better ? '' : "We're watching this",
    });
  }

  // What got done
  const done: DoneRow[] = [];
  const add = (day: string, title: string, under: string, line: string, lineSub: string, by: By) => done.push({ day, title, under, line, lineSub, tone: '', by, side: by === 'us' ? 'We did this' : by === 'practice' ? 'Your practice did this' : '' });
  for (const g of i.guides) {
    if (!isIn(g.fixed_at)) continue;
    const fixes = g.done_fixes.map((n) => g.guide.fixes?.[n]?.title).filter((t): t is string => !!t);
    add(dayOf(g.fixed_at), `${pageTitle(g)} page fixed`, 'Website page', fixes[0] ?? '', fixes.length > 1 ? `And ${plural(fixes.length - 1, 'more change')}` : '', byRole(g.fixed_by_role));
  }
  // Several word changes approved on one page the same day are one piece of work.
  const words = new Map<string, number>();
  for (const c of i.changes) {
    if (!isIn(c.approved_at)) continue;
    if (FIELD[c.field_name]) add(dayOf(c.approved_at), `${fieldName(c.field_name)} for ${c.page_title}`, 'Website page', c.new_text ? `"${c.new_text}"` : '', '', 'us');
    else words.set(`${dayOf(c.approved_at)}|${c.page_title}`, (words.get(`${dayOf(c.approved_at)}|${c.page_title}`) ?? 0) + 1);
  }
  for (const [k, n] of words) add(k.slice(0, 10), `New words on ${k.slice(11)}`, 'Website page', `${plural(n, 'section')} changed`, '', 'us');
  for (const a of i.articles) {
    if (!isIn(a.date_published) || dayOf(a.date_published) > today) continue;
    add(dayOf(a.date_published), 'Article published', `"${a.title}"`, a.author_name ? `Written by ${a.author_name}` : '', '', role(a.created_by));
  }
  for (const p of i.newPages) if (isIn(p.first_published_at)) add(dayOf(p.first_published_at), 'New page published', p.title, '', '', null);
  for (const l of i.links) if (isIn(l.live_on)) add(l.live_on, 'New link to your website', l.name, '', '', l.owner_party === 'agency' ? 'us' : 'practice');
  for (const t of i.talks) if (isIn(t.talk_date) && t.talk_date <= today) add(t.talk_date, 'Talk given', t.title ? `"${t.title}"` : '', t.place ?? '', '', 'practice');
  for (const s of i.steps) if (isIn(s.done_at)) add(dayOf(s.done_at), s.title, 'Marketing plan', '', '', role(s.done_by));
  for (const who of ['us', 'practice', null] as By[]) {
    const mine = i.posts.filter((p) => isIn(p.posted_at) && role(p.posted_by) === who).map((p) => dayOf(p.posted_at)).sort();
    if (mine.length) add(mine[mine.length - 1], `Posted ${mine.length === 1 ? 'once' : `${mine.length} times`} on your Google profile`, 'Google profile', '', '', who);
  }

  // What happened after
  const after: WorkRow[] = [];
  const checked = { up: 0, same: 0, down: 0, unclear: 0 };
  const result = (day: string, title: string, under: string, was: number | null, now: number | null) => {
    const m = moved(was, now);
    checked[m]++;
    after.push({ day, title, under, line: `${spot(now)}, ${wasSpot(was)}`, tone: MOVE[m].tone, lineSub: MOVE[m].text, side: m === 'up' ? "We're leaving it alone" : m === 'down' ? "We're looking at it again" : '' });
  };
  // Waiting rows belong to the month the fix was made, and to this month
  // while they're still open.
  const waiting = (madeOn: string, checkedOn: string | null, checkOn: string, title: string, under: string, lineSub: string, about = '') => {
    const madeHere = madeOn.startsWith(i.month);
    const stillOpen = madeOn <= lastDay && !checkedOn && today.startsWith(i.month);
    if ((!madeHere && !stillOpen) || (checkedOn && checkedOn.startsWith(i.month))) return;
    after.push({ day: madeOn, title, under, line: 'Too soon to tell', tone: '', lineSub, side: checkedOn ? `Checked ${usDate(checkedOn)}` : checkOn >= today ? `We check it ${about}${usDate(checkOn)}` : 'We check it next', waiting: true });
  };
  for (const g of i.guides) {
    if (!g.fixed_at || !g.searches.length) continue;
    const s = g.searches[0];
    const fixedOn = dayOf(g.fixed_at);
    const under = `Page fixed ${usDate(fixedOn)}`;
    if (isIn(g.closed_at)) {
      const now = g.result_positions?.find((p) => p.search === s.search);
      if (now && g.result !== 'unclear') result(dayOf(g.closed_at), pageTitle(g), under, s.now, now.position);
      else {
        checked.unclear++;
        after.push({ day: dayOf(g.closed_at), title: pageTitle(g), under, line: 'No clear answer', tone: '', lineSub: 'The checks jumped around too much to read', side: '' });
      }
    }
    waiting(fixedOn, g.closed_at ? dayOf(g.closed_at) : null, g.check_on ?? addDays(fixedOn, CHECK_AFTER_DAYS), pageTitle(g), under, s.now === null ? '' : `It was #${s.now} before the fix`);
  }
  const checks = new Map(i.items.filter((x) => x.kind === 'after' && x.suggestion_id).map((x) => [x.suggestion_id!, x]));
  // A new title and description on one page, the same day, are one fix.
  const fixes = new Map<string, ChangeRow[]>();
  for (const c of i.changes) {
    const key = `${c.page_id}|${dayOf(c.approved_at)}`;
    fixes.set(key, [...(fixes.get(key) ?? []), c]);
  }
  for (const list of fixes.values()) {
    const madeOn = dayOf(list[0].approved_at);
    const names = [...new Set(list.map((c) => fieldName(c.field_name)))];
    const under = `${names.map((n, k) => (k ? n.replace(/^New /, '') : n)).join(' and ')} ${usDate(madeOn)}`;
    const check = list.map((c) => checks.get(c.id)).find(Boolean);
    const title = list[0].page_title;
    if (check && isIn(check.happened_on)) result(check.happened_on, title, `${under}, "${check.search}"`, check.was, check.now_at);
    // The agents come back to these on a monthly run, so the day is "after".
    // One never checked in 10 weeks stops showing as waiting.
    if (list.some((c) => c.will_check) && (check || addDays(madeOn, 70) >= today)) waiting(madeOn, check?.happened_on ?? null, addDays(madeOn, CHECK_AFTER_DAYS), title, under, '', 'after ');
  }

  return {
    searches: new Set(inMonth.map((r) => r.target_keyword_id)).size,
    checks: weekly([...new Set(inMonth.map((r) => dayOf(r.checked_at)))].map((d) => ({ position: 1, checked_at: `${d}T12:00:00Z` }))).length,
    slipped: slips.length,
    found: newest(found),
    done: newest(done),
    after: newest(after),
    checked,
  };
}
