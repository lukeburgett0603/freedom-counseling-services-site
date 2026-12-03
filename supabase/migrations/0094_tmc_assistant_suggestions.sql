-- TMC Assistant, build phase 2 (plan: Counselor Marking Co./seo-automation/
-- plan.md, section 3.5 and "How the team learns"). One narrow write right:
-- the page optimizer can FILE a suggestion. It still can't approve, apply,
-- publish, or touch any table directly; a person approves every change on
-- the Suggestions screen, which already applies approved text.
--
--   * content_suggestions.reason: one line on why (the diagnosed cause and
--     the search it is meant to help). Shown on the Suggestions screen.
--     Nullable, so existing rows and the owner's own suggestions are fine.
--   * agent_submit_suggestion(): the only way the assistant writes. Pending
--     status always; only page fields the Suggestions screen can apply
--     (meta_title, meta_description, h1, focus_keyword) or a Page text block
--     ('block:<key>'); at most 10 pending assistant suggestions at a time,
--     and never a second pending one for the same page and field.
--   * agent_snapshot() gains 'agent_suggestions': the assistant's own
--     suggestions and what happened to them (status, reviewed date, note),
--     so the team can tell what was approved, when it went live, and learn
--     from rejections. Never anyone else's suggestions.

alter table content_suggestions add column if not exists reason text;

create or replace function agent_submit_suggestion(
  p_page_id uuid,
  p_field_name text,
  p_suggested_value text,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_text text;
  new_id uuid;
begin
  if not is_assistant() then
    raise exception 'not allowed';
  end if;
  if p_field_name not in ('meta_title', 'meta_description', 'h1', 'focus_keyword')
     and p_field_name !~ '^block:[a-z0-9_.-]+$' then
    raise exception 'field % is not one the assistant may suggest', p_field_name;
  end if;
  if coalesce(trim(p_suggested_value), '') = '' or length(p_suggested_value) > 5000 then
    raise exception 'suggested value must be 1 to 5000 characters';
  end if;
  if coalesce(trim(p_reason), '') = '' or length(p_reason) > 500 then
    raise exception 'reason must be 1 to 500 characters';
  end if;
  if (select count(*) from content_suggestions where submitted_by = auth.uid() and status = 'pending') >= 10 then
    raise exception 'too many pending suggestions (10); wait for review';
  end if;
  if exists (
    select 1 from content_suggestions
    where submitted_by = auth.uid() and status = 'pending'
      and page_id = p_page_id and field_name = p_field_name
  ) then
    raise exception 'a pending suggestion for this page and field already exists';
  end if;

  if p_field_name like 'block:%' then
    select value into current_text from content_blocks
    where page_id = p_page_id and block_key = substr(p_field_name, 7);
  else
    select to_jsonb(p)->>p_field_name into current_text from pages p where p.id = p_page_id;
    if not found then
      raise exception 'no such page';
    end if;
  end if;

  insert into content_suggestions (page_id, field_name, current_value, suggested_value, status, submitted_by, reason)
  values (p_page_id, p_field_name, current_text, p_suggested_value, 'pending', auth.uid(), p_reason)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function agent_submit_suggestion(uuid, text, text, text) from public, anon;
grant execute on function agent_submit_suggestion(uuid, text, text, text) to authenticated;

-- agent_snapshot(): same as 0093 plus 'agent_suggestions'.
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
