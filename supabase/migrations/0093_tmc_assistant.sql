-- TMC Assistant: the search growth agents' own login (plan:
-- Counselor Marking Co./seo-automation/plan.md, approved by Luke
-- 2026-11-29). A fourth admin role, 'assistant', deliberately much
-- narrower than 'agency':
--
--   * No table policies at all. Every existing policy checks is_owner(),
--     is_agency() or a staff link, so an assistant login can't read or
--     change any table directly, can't publish, can't email, can't touch
--     the team.
--   * It reads through ONE function, agent_snapshot(), which returns only
--     what the rank analyst and monthly report need: tracked searches and
--     their position history, the latest competitor gaps, page titles and
--     search targets, the content plan, and monthly inquiry and new-client
--     COUNTS. Never a name, email, phone, message or note from an inquiry.
--   * Build phase 2 adds narrow write rights (draft suggestions, ideas,
--     unpublished drafts) in its own migration, each one reviewed then.
--
-- The owner can remove the assistant from Team like any other member;
-- that is the practice's own off switch.

alter table admin_users drop constraint admin_users_role_check;
alter table admin_users add constraint admin_users_role_check
  check (role in ('owner', 'staff', 'agency', 'assistant'));

create or replace function is_assistant()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from admin_users where id = auth.uid() and role = 'assistant' and status = 'active'
  );
$$;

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
        'updated_at', to_jsonb(p)->>'updated_at'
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
    -- Counts only, by calendar month (practice's dates in UTC). No
    -- inquiry content of any kind leaves this function.
    'inquiries_by_month', coalesce((
      select jsonb_agg(jsonb_build_object('month', m.month, 'inquiries', m.inquiries, 'new_clients', m.new_clients) order by m.month)
      from (
        select months.month,
          (select count(*) from leads l where date_trunc('month', l.created_at) = months.month) as inquiries,
          (select count(*) from leads l where date_trunc('month', l.scheduled_at) = months.month) as new_clients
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
