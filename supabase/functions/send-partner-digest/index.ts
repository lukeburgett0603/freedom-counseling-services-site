// The Monday email to the practice owner: "Your step this week" from the
// marketing step library (next-marketing-step phase 4, migration 0098;
// plan: Counselor Marking Co./next-marketing-step/plan.md), what we're
// doing on Done for You, and the referral partner sections (referral
// partners upgrade step 5, migration 0086). One email, not two.
// The email itself is built by _shared/weeklyDigest.ts; the step by the same
// library and queries as Today (_shared/marketingSteps.ts).
//
// Two ways in:
//   - The weekly schedule (pg_cron, Mondays): Authorization: Bearer
//     DIGEST_CRON_SECRET. Sends only when business.partner_digest_enabled
//     is on, there is something to report (a step, or partner news), and
//     none went out in the last six days (so a retried run never doubles up).
//     Turning business.digest_include_step off leaves the step out.
//   - "Send me a test" in the admin: a signed-in owner or agency session
//     with { test: true }. Always sends, to that person only, even with
//     nothing to report, so they can see what it looks like.
// verify_jwt is off for this function (the cron secret isn't a Supabase
// JWT), so the test path checks the session itself.
//
// Privacy: counts and partner names only. Never a client's name or details:
// this goes to an inbox, and the admin is where client records live.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import type { PartnerHealthRow } from '../_shared/partnerHealth.ts';
import { loadStepData, weeklySteps, type RankRow } from '../_shared/marketingSteps.ts';
import { composeDigest, type DigestPartner } from '../_shared/weeklyDigest.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

const REFERRAL_LEAD_SOURCES = ['doctor', 'professional', 'church'];
const DAY = 86_400_000;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const db = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const auth = req.headers.get('Authorization') ?? '';
  const cronSecret = Deno.env.get('DIGEST_CRON_SECRET');
  const body = await req.json().catch(() => ({}));

  // Who is asking: the schedule, or a person testing from the admin.
  // { dry_run: true } with the schedule's secret builds the email and returns
  // it without sending or recording anything (for checking the wording).
  let testTo: string | null = null;
  let dryRun = false;
  if (cronSecret && auth === `Bearer ${cronSecret}`) {
    testTo = null;
    dryRun = body?.dry_run === true;
  } else if (body?.test === true && auth.startsWith('Bearer ')) {
    const caller = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return json({ error: 'Not signed in' }, 401);
    const { data: me } = await db.from('admin_users').select('role, status, email').eq('id', user.id).maybeSingle();
    if (!me || (me.role !== 'owner' && me.role !== 'agency') || me.status !== 'active' || !me.email) {
      return json({ error: 'Only an owner or the agency can send a test.' }, 403);
    }
    testTo = me.email;
  } else {
    return json({ error: 'Unauthorized' }, 401);
  }

  const resendKey = Deno.env.get('NURTURE_RESEND_API_KEY');
  const sender = Deno.env.get('NURTURE_SENDER_EMAIL');
  if (!resendKey || !sender) return json({ error: 'Email sending is not set up for this site.' }, 503);

  const { data: biz } = await db
    .from('business')
    .select('id, display_name, website_domain, lead_notification_email, partner_digest_enabled, partner_digest_email, partner_digest_last_sent_at, digest_include_step')
    .maybeSingle();
  if (!biz) return json({ error: 'No business record' }, 500);

  if (!testTo && !dryRun) {
    if (!biz.partner_digest_enabled) return json({ skipped: 'turned off' });
    if (biz.partner_digest_last_sent_at && Date.now() - new Date(biz.partner_digest_last_sent_at).getTime() < 6 * DAY) {
      return json({ skipped: 'already sent this week' });
    }
  }

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * DAY).toISOString();
  const includeStep = biz.digest_include_step !== false;

  const [pRes, hRes, refRes, toldRes, steps] = await Promise.all([
    db.from('referral_partners').select('id, name, status, archived_at, created_at, priority, next_follow_up').is('archived_at', null),
    db.from('referral_partner_health').select('*'),
    db.from('leads').select('referral_partner_id').not('referral_partner_id', 'is', null).is('lead_magnet_id', null).gte('created_at', weekAgo).limit(1000),
    db.from('leads').select('id').is('referral_partner_id', null).is('lead_magnet_id', null).in('lead_source', REFERRAL_LEAD_SOURCES).gte('created_at', weekAgo).limit(1000),
    // The practice's step: same library and queries as Today (owner view).
    includeStep
      ? loadStepData(db, {
          counselorId: null,
          rankRows: db
            .from('keyword_rank_snapshots')
            .select('target_keyword_id, position, checked_at')
            .gte('checked_at', new Date(now.getTime() - 15 * DAY).toISOString())
            .order('checked_at', { ascending: false })
            .limit(1000)
            .then((r: { data: RankRow[] | null }) => r.data ?? []),
        })
          .then(({ facts, status, custom }) => weeklySteps(facts, status, custom))
          .catch((e: unknown) => {
            console.error('send-partner-digest: step not loaded', e);
            return null;
          })
      : Promise.resolve(null),
  ]);
  if (pRes.error) return json({ error: pRes.error.message }, 500);

  const site = biz.website_domain ? `https://${String(biz.website_domain).replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : '';
  const digest = composeDigest({
    now,
    site,
    partners: (pRes.data ?? []) as DigestPartner[],
    health: (hRes.data ?? []) as PartnerHealthRow[],
    referralsByPartner: (refRes.data ?? []).map((l: { referral_partner_id: string }) => l.referral_partner_id),
    unlinked: (toldRes.data ?? []).length,
    steps,
    test: Boolean(testTo),
  });
  if (digest.nothing && !testTo && !dryRun) return json({ skipped: 'nothing to report' });

  const recipients = testTo
    ? [testTo]
    : String(biz.partner_digest_email || biz.lead_notification_email || '')
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
  if (dryRun) return json({ dry_run: true, would_send_to: recipients, subject: digest.subject, text: digest.text });
  if (!recipients.length) return json({ skipped: 'no recipient address' });

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: biz.display_name ? `${String(biz.display_name).replace(/["<>]/g, '')} <${sender}>` : sender,
      to: recipients,
      subject: digest.subject,
      html: digest.html,
      text: digest.text,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error('send-partner-digest: Resend rejected the email', { status: res.status, detail });
    return json({ error: `The email wasn't sent (error ${res.status}).` }, 502);
  }
  if (!testTo) await db.from('business').update({ partner_digest_last_sent_at: new Date().toISOString() }).eq('id', biz.id);

  return json({ ok: true, sent_to: recipients, test: Boolean(testTo), ...digest.counts });
});
