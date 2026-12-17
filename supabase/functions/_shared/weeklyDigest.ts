// The Monday email to the practice owner (send-partner-digest): "Your step
// this week" from the marketing step library (next-marketing-step phase 4,
// 2026-12-06), what we're doing on Done for You, then the referral partner
// sections (referral partners upgrade step 5, migration 0086).
//
// Pure: no database or network. The Edge Function loads the data and sends;
// scripts can build a preview from the same code.
//
// Privacy: counts and partner names only. Never a client's name or details.
import { partnerHealth, type PartnerHealthRow } from './partnerHealth.ts';
import { SYSTEM_STEP_LABELS, type Candidate, type PlanEntry } from './marketingSteps.ts';
import type { SiteProblem } from './connectedSite.ts';

export type DigestPartner = {
  id: string;
  name: string;
  status: string;
  archived_at: string | null;
  created_at: string;
  priority: string | null;
  next_follow_up: string | null;
};

export type DigestInput = {
  now: Date;
  site: string; // https://example.org, or '' if unknown
  partners: DigestPartner[];
  health: PartnerHealthRow[];
  referralsByPartner: string[]; // partner ids of this week's referred inquiries, one per inquiry
  unlinked: number; // referred inquiries not linked to a partner
  steps: { step: Candidate | null; weDoing: Candidate[]; weDone: PlanEntry[] } | null; // null = left out
  plan?: string | null; // the Fill Plan's line (counts only), shown above the step
  // A connected site's latest weekly check (Connect): problems still open.
  // Empty or missing for a site we built.
  website?: { url: string; problems: SiteProblem[]; dfy: boolean } | null;
  test: boolean;
};

export type Digest = {
  nothing: boolean;
  subject: string;
  html: string;
  text: string;
  counts: { reach: number; followUps: number; newReferrals: number; unlinked: number; step: string | null };
};

const DAY = 86_400_000;
const ymd = (d: Date) => d.toISOString().slice(0, 10);
function shortDate(value: string): string {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

export function composeDigest(i: DigestInput): Digest {
  const today = ymd(i.now);
  const weekOut = ymd(new Date(i.now.getTime() + 6 * DAY));
  const health = new Map(i.health.map((r) => [r.partner_id, r]));
  const byId = new Map(i.partners.map((p) => [p.id, p]));

  // ---------------------------------------------------- referral partners
  const refCounts = new Map<string, number>();
  for (const id of i.referralsByPartner) refCounts.set(id, (refCounts.get(id) ?? 0) + 1);
  const newRefs = [...refCounts.entries()]
    .map(([id, n]) => ({ name: byId.get(id)?.name ?? 'A partner', n }))
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const followUps = i.partners
    .filter((p) => p.status !== 'inactive' && p.next_follow_up && p.next_follow_up <= weekOut)
    .sort((a, b) => a.next_follow_up!.localeCompare(b.next_follow_up!));
  const reach = i.partners
    .filter((p) => p.status === 'active' && !(p.next_follow_up && p.next_follow_up >= today))
    .map((p) => ({ p, h: partnerHealth(p, health.get(p.id), i.now) }))
    .filter(({ h }) => h.stoppedReferring || h.state === 'cold' || h.state === 'due')
    .sort((a, b) => (a.h.stoppedReferring ? 0 : a.h.state === 'cold' ? 1 : 2) - (b.h.stoppedReferring ? 0 : b.h.state === 'cold' ? 1 : 2));
  const partnersQuiet = newRefs.length === 0 && i.unlinked === 0 && followUps.length === 0 && reach.length === 0;

  const refItems = newRefs.map((r) => `${esc(r.name)}: ${plural(r.n, 'new inquiry', 'new inquiries')}`);
  if (i.unlinked) {
    const u = i.unlinked;
    refItems.push(`${plural(u, 'inquiry', 'inquiries')} said a doctor, professional or church referred them but ${u === 1 ? "isn't" : "aren't"} linked to a partner yet. Link ${u === 1 ? 'it' : 'them'} in Inquiries so ${u === 1 ? 'it counts' : 'they count'}.`);
  }
  const followItems = followUps.map((p) => `${esc(p.name)}: ${p.next_follow_up! < today ? `overdue (was due ${shortDate(p.next_follow_up!)})` : p.next_follow_up === today ? 'due today' : `due ${shortDate(p.next_follow_up!)}`}`);
  const reachItems = reach.map(({ p, h }) =>
    h.stoppedReferring
      ? `${esc(p.name)}: no referral in ${h.stoppedReferring.daysSince} days (usually every ${h.stoppedReferring.usualGap}). A check-in or thank-you can help.`
      : h.daysSinceContact === null
        ? `${esc(p.name)}: active partner with no contact logged yet`
        : `${esc(p.name)}: ${h.state === 'cold' ? 'going cold' : 'due for a touch'}, last contact ${h.daysSinceContact} days ago`
  );

  // --------------------------------------------------- your step this week
  const step = i.steps?.step ?? null;
  const weDoing = i.steps?.weDoing ?? [];
  const weDone = i.steps?.weDone ?? [];
  const link = (href: string) => (/^https?:/.test(href) ? href : i.site ? `${i.site}${href.replace(/\/?$/, '/')}` : '');
  const todayLink = i.site ? `${i.site}/admin/today/` : '';
  const planLink = i.site ? `${i.site}/admin/marketing-plan/` : '';
  const stepLink = step?.link ? link(step.link.href) : '';

  const siteProblems = i.website?.problems ?? [];
  const nothing = !step && !weDoing.length && !weDone.length && partnersQuiet && !siteProblems.length;
  const SITE_LINES: Record<SiteProblem, string> = {
    'form-missing': "We couldn't find the inquiry form on your website. New inquiries may not be reaching you.",
    'other-form': 'Your website has another form besides ours, so some inquiries may not reach your dashboard.',
    unreachable: "We couldn't reach your website when we checked it.",
  };
  const siteItems = siteProblems.map((p) => SITE_LINES[p]);
  const siteNote = i.website?.dfy ? "We're on it." : 'Open Website connection to fix it, then choose Check my website.';
  const connectLink = i.site ? `${i.site}/admin/connect/` : '';

  // ---------------------------------------------------------------- html
  const h2 = (t: string) => `<p style="margin:26px 0 8px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6b7280;">${esc(t)}</p>`;
  const list = (items: string[]) => `<ul style="margin:0;padding-left:20px;">${items.map((x) => `<li style="margin:0 0 4px;">${x}</li>`).join('')}</ul>`;
  const sub = (title: string, items: string[]) => (items.length ? `<p style="margin:14px 0 6px;font-weight:600;">${esc(title)}</p>${list(items)}` : '');

  const websiteHtml = siteItems.length
    ? `${h2('Your website')}${list(siteItems.map(esc))}<p style="margin:6px 0 0;font-size:13px;color:#6b7280;">${esc(siteNote)}${connectLink && !i.website?.dfy ? ` <a href="${connectLink}">Open Website connection</a>` : ''}</p>`
    : '';
  let stepHtml = '';
  if (step) {
    stepHtml = `${h2('Your step this week')}
${i.plan ? `<p style="margin:0 0 12px;color:#374151;">${esc(i.plan)}</p>` : ''}
<div style="border:1px solid #e5e7eb;border-radius:10px;padding:16px 18px;">
<p style="margin:0 0 4px;font-size:12.5px;color:#6b7280;">${esc(SYSTEM_STEP_LABELS[step.step])}${step.time ? ` &middot; ${esc(step.time.toLowerCase())}` : ''}</p>
<p style="margin:0 0 8px;font-size:17px;font-weight:600;line-height:1.35;">${esc(step.title)}</p>
${step.why ? `<p style="margin:0 0 10px;color:#374151;">${esc(step.why)}</p>` : ''}
${step.howTo.length ? `<ol style="margin:0 0 12px;padding-left:20px;color:#374151;">${step.howTo.map((x) => `<li style="margin:0 0 4px;">${esc(x)}</li>`).join('')}</ol>` : ''}
${stepLink ? `<p style="margin:0 0 6px;"><a href="${stepLink}" style="display:inline-block;padding:9px 16px;border-radius:8px;background:#1f2328;color:#ffffff;text-decoration:none;font-weight:600;">${esc(step.link!.text)}</a></p>` : ''}
<p style="margin:8px 0 0;font-size:13px;color:#6b7280;">${step.done === 'auto' ? 'This one clears on its own once it\'s done.' : 'When it\'s done, mark it on Today and the next one appears.'}${todayLink ? ` <a href="${todayLink}">Open Today</a>` : ''}</p>
</div>`;
  }
  let weHtml = '';
  if (weDoing.length || weDone.length) {
    weHtml = `${h2("What we're doing")}
${list([
  ...weDone.map((e) => `${esc(e.weTitle ?? e.title)}: <span style="color:#15803d;">done</span>`),
  ...weDoing.map((c) => `${esc(c.weTitle ?? c.title)}${c.due ? ` (by ${shortDate(c.due)})` : ''}`),
])}
<p style="margin:6px 0 0;font-size:13px;color:#6b7280;">Therapy Marketing Co. handles these. Nothing to do unless we ask.</p>`;
  }
  const partnersHtml = partnersQuiet
    ? ''
    : `${h2('Referral partners')}${sub('Time to reach out', reachItems)}${sub('Follow-ups due this week', followItems)}${sub('New referrals in the last 7 days', refItems)}${
        i.site ? `<p style="margin:14px 0 0;"><a href="${i.site}/admin/referral-partners/">Open Referral partners</a> &middot; <a href="${i.site}/admin/analytics/referrals/">Referral report</a></p>` : ''
      }`;

  const intro = nothing
    ? 'Nothing needs your attention this week: no marketing step waiting, no follow-ups due, no partners going quiet, and no new referrals. (This is a test, so it was sent anyway. A real week like this sends nothing.)'
    : step
      ? 'Here is your one marketing step for the week, and where your referral relationships stand.'
      : 'Here is where your referral relationships stand this week.';
  const footer = `You get this email every Monday because it's turned on in your admin (Settings, Emails).${planLink ? ` See every step on your <a href="${planLink}">marketing plan</a>.` : ''} Client names are never included.`;
  const html = `<div style="${FONT}font-size:15px;line-height:1.55;color:#1f2328;max-width:600px;">
<p style="margin:0 0 6px;">${esc(intro)}</p>
${websiteHtml}
${stepHtml}
${weHtml}
${partnersHtml}
<p style="margin:26px 0 0;font-size:12.5px;color:#6b7280;">${footer}</p>
</div>`;

  // ---------------------------------------------------------------- text
  const tsec = (title: string, items: string[]) => (items.length ? `${title}\n${items.map((x) => `- ${strip(x)}`).join('\n')}\n\n` : '');
  let text = `${intro}\n\n`;
  if (siteItems.length) text += `YOUR WEBSITE\n${siteItems.map((x) => `- ${x}`).join('\n')}\n${siteNote}${connectLink && !i.website?.dfy ? ` ${connectLink}` : ''}\n\n`;
  if (step) {
    text += `YOUR STEP THIS WEEK\n${i.plan ? `${i.plan}\n\n` : ''}${step.title}\n${SYSTEM_STEP_LABELS[step.step]}${step.time ? `, ${step.time.toLowerCase()}` : ''}\n`;
    if (step.why) text += `${step.why}\n`;
    text += step.howTo.map((x, n) => `${n + 1}. ${x}`).join('\n') + '\n';
    if (stepLink) text += `${step.link!.text}: ${stepLink}\n`;
    text += `${step.done === 'auto' ? "This one clears on its own once it's done." : "When it's done, mark it on Today and the next one appears."}${todayLink ? ` Today: ${todayLink}` : ''}\n\n`;
  }
  if (weDoing.length || weDone.length) {
    text += tsec("WHAT WE'RE DOING", [
      ...weDone.map((e) => `${e.weTitle ?? e.title}: done`),
      ...weDoing.map((c) => `${c.weTitle ?? c.title}${c.due ? ` (by ${shortDate(c.due)})` : ''}`),
    ]);
  }
  if (!partnersQuiet) {
    text += 'REFERRAL PARTNERS\n';
    text += tsec('Time to reach out', reachItems) + tsec('Follow-ups due this week', followItems) + tsec('New referrals in the last 7 days', refItems);
    if (i.site) text += `Referral partners: ${i.site}/admin/referral-partners/\nReferral report: ${i.site}/admin/analytics/referrals/\n\n`;
  }
  text += strip(footer.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '$2 ($1)'));

  // ------------------------------------------------------------- subject
  const counts = [
    reach.length ? `${plural(reach.length, 'partner')} to reach out to` : '',
    followUps.length ? plural(followUps.length, 'follow-up') : '',
    newRefs.length ? plural(newRefs.reduce((s, r) => s + r.n, 0), 'new referral') : '',
  ].filter(Boolean);
  const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
  const subject = step
    ? `Your step this week: ${clip(step.title, 80)}`
    : nothing
      ? 'This week: all caught up'
      : `Referral partners this week: ${counts.join(', ') || 'a few things to check'}`;

  return {
    nothing,
    subject: i.test ? `[Test] ${subject}` : subject,
    html,
    text,
    counts: { reach: reach.length, followUps: followUps.length, newReferrals: newRefs.length, unlinked: i.unlinked, step: step?.key ?? null },
  };
}
