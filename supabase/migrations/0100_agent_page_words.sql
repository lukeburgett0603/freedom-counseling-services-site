-- Growth agents read the words on each page (plan: Counselor Marking Co./
-- seo-automation/plan.md, section 10; Luke, 2026-12-08). Practices now save
-- their own page words (0099), so the agents check those words on every
-- full run and send wording fixes when the words hold a page back.
--
--   * agent_snapshot(): each page gains 'words' (the older layouts' word
--     fields), 'blocks' (a designed page's text and list blocks; photos
--     left out) with when each block last changed and by which ROLE, and
--     'words_updated_at'. Everything else is unchanged from 0094. Still
--     nothing from an inquiry beyond monthly counts.
--   * No new write right: agent_submit_suggestion() (0094) already accepts
--     'block:<key>', and the Suggestions screen already applies it.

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
