-- Inquiry counts with no names (HIPAA plan, Counselor Marking Co./hipaa/
-- aws-inquiry-plan.md, design step 6; 2026-12-11).
--
-- Inquiries are moving to TMC's AWS service, so everything on the Supabase
-- side that used to read the `leads` table (the Monday email, marketing
-- steps, the referral partner report, the growth agents) reads these counts
-- instead. They hold numbers only: no name, contact, message or inquiry id.
--
--   inquiry_daily_counts  (day in UTC, metric, dimension) -> value
--     requests             appointment requests received that day
--     guides               guide downloads received that day
--     new_clients          inquiries marked scheduled, by the day they were
--                          (dimension 'guide' = came from a free guide, else '')
--     partner_referrals    requests from a referral partner's link (dimension = partner id)
--     source_no_partner    requests with no partner link, by "how did you hear" (dimension = source)
--     clients_missing_source  scheduled, not archived, no "how did you hear",
--                          by scheduled day (dimension = assigned counselor id or '')
--   inquiry_open_counts   (counselor_page_id or '', metric) -> value, current state
--     open_without_next_step  contacted, not archived, no next step and no follow-up date
--
-- Who fills them:
--   * While a practice's inquiries are still in Supabase
--     (business.inquiries_on_aws = false), refresh_inquiry_counts() rebuilds
--     them from `leads` after every change (statement triggers below).
--   * Once moved, the AWS service rebuilds them through
--     replace_inquiry_counts() (service role only), and the triggers stop.
-- Same rules on both sides: aws/inquiries/src/counts.ts must match
-- refresh_inquiry_counts(); aws/inquiries/test/counts-sql.test.ts checks it.

alter table business add column if not exists inquiries_on_aws boolean not null default false;

create table inquiry_daily_counts (
  day date not null,
  metric text not null check (metric in (
    'requests', 'guides', 'new_clients', 'partner_referrals', 'source_no_partner', 'clients_missing_source'
  )),
  dimension text not null default '',
  value integer not null check (value > 0),
  primary key (day, metric, dimension)
);

create table inquiry_open_counts (
  counselor_page_id text not null default '',
  metric text not null check (metric in ('open_without_next_step')),
  value integer not null check (value > 0),
  primary key (counselor_page_id, metric)
);

alter table inquiry_daily_counts enable row level security;
alter table inquiry_open_counts enable row level security;

create policy "admin and counselors can read daily inquiry counts" on inquiry_daily_counts
  for select using (is_owner() or is_agency() or linked_counselor_page_id() is not null);
create policy "admin and counselors can read open inquiry counts" on inquiry_open_counts
  for select using (is_owner() or is_agency() or linked_counselor_page_id() is not null);

-- Rebuilds both tables from `leads`. A no-op once the practice is on AWS.
create or replace function refresh_inquiry_counts() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from business where inquiries_on_aws) then
    return;
  end if;
  -- One rebuild at a time: two inquiries arriving together would otherwise
  -- both write the same day's row, and the second would fail.
  perform pg_advisory_xact_lock(hashtext('inquiry_counts'));
  delete from inquiry_daily_counts where true;
  delete from inquiry_open_counts where true;

  insert into inquiry_daily_counts (day, metric, dimension, value)
  select d, m, dim, count(*)::int from (
    select (created_at at time zone 'utc')::date as d,
           case when lead_magnet_id is null then 'requests' else 'guides' end as m,
           '' as dim
      from leads
    union all
    select (scheduled_at at time zone 'utc')::date, 'new_clients',
           case when lead_magnet_id is null then '' else 'guide' end
      from leads where scheduled_at is not null
    union all
    select (created_at at time zone 'utc')::date, 'partner_referrals', referral_partner_id::text
      from leads where referral_partner_id is not null and lead_magnet_id is null
    union all
    select (created_at at time zone 'utc')::date, 'source_no_partner', lead_source
      from leads where referral_partner_id is null and lead_magnet_id is null and coalesce(lead_source, '') <> ''
    union all
    select (coalesce(scheduled_at, created_at) at time zone 'utc')::date, 'clients_missing_source',
           coalesce(assigned_counselor_page_id::text, '')
      from leads
      where status = 'scheduled' and lead_magnet_id is null and archived_at is null
        and (lead_source is null or lead_source = '')
  ) x
  group by d, m, dim;

  insert into inquiry_open_counts (counselor_page_id, metric, value)
  select coalesce(assigned_counselor_page_id::text, ''), 'open_without_next_step', count(*)::int
    from leads
    where status = 'contacted' and lead_magnet_id is null and archived_at is null
      and coalesce(btrim(next_step), '') = '' and follow_up_date is null
    group by 1;
end $$;
revoke all on function refresh_inquiry_counts() from public, anon, authenticated;

create or replace function refresh_inquiry_counts_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- An inquiry is always saved, even if counting it fails. The next change
  -- rebuilds the counts from scratch.
  begin
    perform refresh_inquiry_counts();
  exception when others then
    raise warning 'inquiry counts not refreshed: %', sqlerrm;
  end;
  return null;
end $$;

create trigger leads_refresh_counts
  after insert or update or delete or truncate on leads
  for each statement execute function refresh_inquiry_counts_trigger();

-- The AWS service's write: replaces both tables in one transaction.
-- p_daily: [{day, metric, dimension, value}], p_open: [{counselor_page_id, metric, value}]
create or replace function replace_inquiry_counts(p_daily jsonb, p_open jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('inquiry_counts'));
  delete from inquiry_daily_counts where true;
  delete from inquiry_open_counts where true;
  insert into inquiry_daily_counts (day, metric, dimension, value)
    select (r->>'day')::date, r->>'metric', coalesce(r->>'dimension', ''), (r->>'value')::int
    from jsonb_array_elements(coalesce(p_daily, '[]'::jsonb)) r;
  insert into inquiry_open_counts (counselor_page_id, metric, value)
    select coalesce(r->>'counselor_page_id', ''), r->>'metric', (r->>'value')::int
    from jsonb_array_elements(coalesce(p_open, '[]'::jsonb)) r;
end $$;
revoke all on function replace_inquiry_counts(jsonb, jsonb) from public, anon, authenticated;

-- Fill them now.
select refresh_inquiry_counts();

-- Referral partner report: from the counts (day precision) instead of `leads`.
create or replace view referral_partner_health
with (security_invoker = true) as
select
  p.id as partner_id,
  (select max(a.occurred_on) from referral_partner_activities a
    where a.partner_id = p.id and a.activity_type not in ('note', 'stage')) as last_contact_on,
  (select coalesce(sum(c.value), 0)::bigint from inquiry_daily_counts c
    where c.metric = 'partner_referrals' and c.dimension = p.id::text) as referral_count,
  (select min(c.day)::timestamp at time zone 'utc' from inquiry_daily_counts c
    where c.metric = 'partner_referrals' and c.dimension = p.id::text) as first_referral_at,
  (select max(c.day)::timestamp at time zone 'utc' from inquiry_daily_counts c
    where c.metric = 'partner_referrals' and c.dimension = p.id::text) as last_referral_at,
  (select min(a.occurred_on) from referral_partner_activities a
    where a.partner_id = p.id and a.activity_type not in ('note', 'stage', 'reply')) as first_contact_on
from referral_partners p;

-- Growth agents: monthly counts from the counts table. Otherwise unchanged from 0100.
create or replace function agent_snapshot(weeks integer default 16)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  since timestamptz := now() - make_interval(weeks => greatest(1, least(weeks, 104)));
  latest_gap timestamptz;
  result jsonb;
begin
  if not (is_assistant() or is_agency()) then
    raise exception 'not allowed';
  end if;

  select max(checked_at) into latest_gap from keyword_gap_snapshots;

  select jsonb_build_object(
    'generated_at', now(),
    'since', since,
    'business', (
      select jsonb_build_object(
        'display_name', b.display_name,
        'website_domain', to_jsonb(b)->>'website_domain',
        'mangools_location_id', to_jsonb(b)->'mangools_location_id',
        'seo_competitor_domains', to_jsonb(b)->'seo_competitor_domains'
      )
      from business b limit 1
    ),
    'target_keywords', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id,
        'keyword', k.keyword,
        'search_volume', k.search_volume,
        'priority', k.priority,
        'status', k.status,
        'history', coalesce((
          select jsonb_agg(jsonb_build_object(
            'checked_at', s.checked_at,
            'position', s.position,
            'ranking_url', s.ranking_url
          ) order by s.checked_at)
          from keyword_rank_snapshots s
          where s.target_keyword_id = k.id and s.checked_at >= since
        ), '[]'::jsonb)
      ) order by k.keyword)
      from target_keywords k
    ), '[]'::jsonb),
    'competitor_gaps', jsonb_build_object(
      'checked_at', latest_gap,
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object(
          'keyword', g.keyword,
          'search_volume', g.search_volume,
          'competitor_domain', g.competitor_domain
        ) order by g.search_volume desc nulls last)
        from keyword_gap_snapshots g
        where g.checked_at = latest_gap
      ), '[]'::jsonb)
    ),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'slug', p.slug,
        'title', p.title,
        'page_type', p.page_type,
        'status', p.status,
        'h1', to_jsonb(p)->>'h1',
        'meta_title', p.meta_title,
        'meta_description', p.meta_description,
        'focus_keyword', p.focus_keyword,
        'category', to_jsonb(p)->>'category',
        'updated_at', to_jsonb(p)->>'updated_at',
        -- 0100: the words on the page. Older layouts keep them in page
        -- fields; designed layouts in content_blocks (text and lists only,
        -- never photos). Who last changed a block is given as a role
        -- (owner, staff, agency), never a person.
        'words', jsonb_strip_nulls(jsonb_build_object(
          'hero_subhead', to_jsonb(p)->'hero_subhead',
          'storybrand_problem', to_jsonb(p)->'storybrand_problem',
          'storybrand_guide_empathy', to_jsonb(p)->'storybrand_guide_empathy',
          'storybrand_pitch', to_jsonb(p)->'storybrand_pitch',
          'storybrand_success', to_jsonb(p)->'storybrand_success',
          'storybrand_failure', to_jsonb(p)->'storybrand_failure',
          'copy', to_jsonb(p)->'copy',
          'plan_steps', to_jsonb(p)->'plan_steps',
          'faqs', to_jsonb(p)->'faqs',
          'concerns', to_jsonb(p)->'concerns'
        )),
        'blocks', coalesce((
          select jsonb_agg(jsonb_build_object(
            'key', cb.block_key,
            'value', cb.value,
            'updated_at', cb.updated_at,
            'updated_by_role', (select au.role from admin_users au where au.id = cb.updated_by)
          ) order by cb.block_key)
          from content_blocks cb
          where cb.page_id = p.id
            and not (jsonb_typeof(cb.value) = 'object' and cb.value ? 'url')
        ), '[]'::jsonb),
        'words_updated_at', (select max(cb.updated_at) from content_blocks cb where cb.page_id = p.id)
      ) order by p.slug)
      from pages p
    ), '[]'::jsonb),
    'content_plan', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'keyword', c.keyword,
        'target_question', c.target_question,
        'content_type', c.content_type,
        'category', c.category,
        'status', c.status,
        'priority', c.priority,
        'search_volume', c.search_volume,
        'linked_page_id', c.linked_page_id,
        'created_at', c.created_at
      ) order by c.created_at)
      from content_plan_items c
    ), '[]'::jsonb),
    'agent_suggestions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', cs.id,
        'page_id', cs.page_id,
        'field_name', cs.field_name,
        'suggested_value', cs.suggested_value,
        'reason', cs.reason,
        'status', cs.status,
        'created_at', cs.created_at,
        'reviewed_at', cs.reviewed_at,
        'reviewer_note', cs.reviewer_note
      ) order by cs.created_at)
      from content_suggestions cs
      where cs.submitted_by in (select id from admin_users where role = 'assistant')
    ), '[]'::jsonb),
    -- Counts only, by calendar month (practice's dates in UTC). No
    -- inquiry content of any kind leaves this function.
    'inquiries_by_month', coalesce((
      select jsonb_agg(jsonb_build_object('month', m.month, 'inquiries', m.inquiries, 'new_clients', m.new_clients) order by m.month)
      from (
        select months.month,
          (select coalesce(sum(c.value), 0) from inquiry_daily_counts c where c.metric in ('requests', 'guides') and c.day >= months.month::date and c.day < (months.month + interval '1 month')::date) as inquiries,
          (select coalesce(sum(c.value), 0) from inquiry_daily_counts c where c.metric = 'new_clients' and c.day >= months.month::date and c.day < (months.month + interval '1 month')::date) as new_clients
        from (
          select generate_series(date_trunc('month', now()) - interval '12 months', date_trunc('month', now()), interval '1 month') as month
        ) months
      ) m
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function agent_snapshot(integer) from public, anon;
grant execute on function agent_snapshot(integer) to authenticated;
