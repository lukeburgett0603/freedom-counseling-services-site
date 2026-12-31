-- Website pages to fix or create (approved by Luke 12/31/2026; plan:
-- Counselor Marking Co./platform-ux/screens/pages-plan/audit-2026-12-31.md).
--
--   * page_guides: one guide per page that slipped on Google and stayed down.
--     The search growth agents research it and file it; the practice follows
--     it in the Page Builder. Status:
--       watching  the page dipped, but changing words wouldn't help (yet);
--                 watch_reason says why. Shown in one quiet line.
--       ready     on "Fix these pages", with one to three fixes
--       fixed     the changes are published; Google is checked on check_on
--       closed    checked: result 'recovered', 'still_down' or 'unclear'
--     searches keeps each search's usual spot from BEFORE the slip, so a
--     long slip can't quietly become the new normal.
--   * page_guide_update(): what a person may change: which fixes are done,
--     and that the page was published. Moves the guide to 'fixed'.
--   * agent_file_page_guide() / agent_close_page_guide() / agent_page_guides():
--     the assistant's only access. It can't change a page, and it can't touch
--     a guide someone has started.
--   * agent_submit_page_idea(): the assistant proposes a new page (a
--     content_plan_items row). offered_by says who at the practice offers it.
--
-- Guides hold advice about a page. Never copy from another website, and
-- never anything about a client.

create table page_guides (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references pages(id) on delete cascade,
  status text not null check (status in ('watching', 'ready', 'fixed', 'closed')),
  -- [{ "search", "volume", "usual", "now", "since" }], the main search first
  searches jsonb not null default '[]' check (jsonb_typeof(searches) = 'array'),
  -- { "going_on", "how_we_know", "fixes": [{ "title", "what", "starter",
  --   "block", "confidence", "cause" }], "leave_alone": [], "why", "cant_fix" }
  guide jsonb not null default '{}' check (jsonb_typeof(guide) = 'object'),
  -- Which fixes (by place in the list, from 0) the practice marked done.
  done_fixes integer[] not null default '{}',
  watch_reason text check (watch_reason is null or char_length(watch_reason) <= 300),
  down_since date,
  read_on date,
  published_at timestamptz,
  fixed_at timestamptz,
  check_on date,
  closed_at timestamptz,
  result text check (result is null or result in ('recovered', 'still_down', 'unclear')),
  -- [{ "search", "position" }] at the check
  result_positions jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One open guide per page.
create unique index page_guides_open_idx on page_guides (page_id) where status <> 'closed';

alter table page_guides enable row level security;

create policy "owner and agency can read page guides" on page_guides
  for select using (is_owner() or is_agency());
create policy "counselor can read own page guide" on page_guides
  for select using (linked_counselor_page_id() is not null and page_id = linked_counselor_page_id());
create policy "agency can delete page guides" on page_guides
  for delete using (is_agency());

revoke all on page_guides from anon;
grant select, delete on page_guides to authenticated;

alter table content_plan_items add column if not exists offered_by text
  check (offered_by is null or char_length(offered_by) <= 120);

-- ------------------------------------------------------- a person's changes
-- p_done: every fix marked done. p_published: true when the changes just went
-- live, false when there are changes that aren't live yet, null for no change.
-- p_finish: skip what's left. A guide moves to 'fixed' once its changes are
-- live and every fix is done (or the rest are skipped).
create or replace function page_guide_update(
  p_guide_id uuid,
  p_done integer[] default null,
  p_published boolean default null,
  p_finish boolean default false
)
returns page_guides
language plpgsql
security definer
set search_path = public
as $$
declare
  g page_guides;
  total integer;
begin
  select * into g from page_guides where id = p_guide_id for update;
  if not found then
    raise exception 'This guide was not found.';
  end if;
  if not (
    is_agency()
    or (
      (select service_plan from business limit 1) is distinct from 'done_for_you'
      and (is_owner() or coalesce(g.page_id = linked_counselor_page_id(), false))
    )
  ) then
    raise exception 'not allowed';
  end if;
  if g.status <> 'ready' then
    raise exception 'This guide is already finished.';
  end if;

  total := jsonb_array_length(coalesce(g.guide->'fixes', '[]'::jsonb));
  if p_done is not null then
    g.done_fixes := coalesce((select array_agg(distinct d order by d) from unnest(p_done) d where d >= 0 and d < total), '{}');
  end if;
  if p_published is not null then
    g.published_at := case when p_published then now() else null end;
  end if;
  if g.published_at is not null and (cardinality(g.done_fixes) >= total or (p_finish and cardinality(g.done_fixes) > 0)) then
    g.status := 'fixed';
    g.fixed_at := now();
    g.check_on := current_date + 28;
  end if;

  update page_guides
  set done_fixes = g.done_fixes, published_at = g.published_at, status = g.status,
      fixed_at = g.fixed_at, check_on = g.check_on, updated_at = now()
  where id = g.id
  returning * into g;
  return g;
end;
$$;
revoke all on function page_guide_update(uuid, integer[], boolean, boolean) from public, anon;
grant execute on function page_guide_update(uuid, integer[], boolean, boolean) to authenticated;

-- -------------------------------------------------------- assistant: guides
create or replace function agent_file_page_guide(
  p_page_id uuid,
  p_status text,
  p_searches jsonb,
  p_down_since date,
  p_guide jsonb default '{}',
  p_read_on date default null,
  p_watch_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  old page_guides;
  new_id uuid;
  f jsonb;
  k text;
begin
  if not is_assistant() then
    raise exception 'not allowed';
  end if;
  if p_status is null or p_status not in ('watching', 'ready') then
    raise exception 'status must be watching or ready';
  end if;
  if not exists (select 1 from pages where id = p_page_id and status = 'content-complete' and page_type <> 'Blog Post') then
    raise exception 'that page is not a live website page';
  end if;
  if p_down_since is null then
    raise exception 'down_since is required';
  end if;
  if p_searches is null or jsonb_typeof(p_searches) <> 'array' or jsonb_array_length(p_searches) not between 1 and 10 then
    raise exception 'searches must list 1 to 10 searches';
  end if;
  for f in select * from jsonb_array_elements(p_searches) loop
    if coalesce(f->>'search', '') = '' or coalesce(f->>'usual', '') !~ '^[0-9]{1,3}$' then
      raise exception 'each search needs its words and its usual spot';
    end if;
  end loop;
  if length(p_guide::text) > 12000 or p_guide::text like '%—%' or coalesce(p_watch_reason, '') like '%—%' then
    raise exception 'the guide is too long or has an em-dash';
  end if;

  if p_status = 'ready' then
    if p_read_on is null then
      raise exception 'read_on is required: the date the pages above were read';
    end if;
    foreach k in array array['going_on', 'how_we_know', 'why', 'cant_fix'] loop
      if coalesce(trim(p_guide->>k), '') = '' then
        raise exception 'the guide needs %', k;
      end if;
    end loop;
    if coalesce(jsonb_typeof(p_guide->'leave_alone'), '') <> 'array' or jsonb_array_length(p_guide->'leave_alone') not between 1 and 6 then
      raise exception 'the guide needs 1 to 6 things to leave alone';
    end if;
    if coalesce(jsonb_typeof(p_guide->'fixes'), '') <> 'array' or jsonb_array_length(p_guide->'fixes') not between 1 and 3 then
      raise exception 'the guide needs 1 to 3 fixes';
    end if;
    for f in select * from jsonb_array_elements(p_guide->'fixes') loop
      if coalesce(trim(f->>'title'), '') = '' or coalesce(trim(f->>'what'), '') = '' then
        raise exception 'each fix needs a title and what to do';
      end if;
      if coalesce(f->>'confidence', '') not in ('most_likely', 'likely', 'may') then
        raise exception 'each fix needs a confidence: most_likely, likely or may';
      end if;
    end loop;
  elsif coalesce(trim(p_watch_reason), '') = '' then
    raise exception 'watch_reason is required: why changing words will not help yet';
  end if;

  select * into old from page_guides where page_id = p_page_id and status <> 'closed' for update;
  if found then
    if old.status = 'fixed' then
      raise exception 'this page is waiting on Google; close its guide first';
    end if;
    if old.status = 'ready' and (cardinality(old.done_fixes) > 0 or old.published_at is not null) then
      raise exception 'someone has started this guide; leave it alone';
    end if;
    delete from page_guides where id = old.id;
  end if;

  insert into page_guides (page_id, status, searches, guide, down_since, read_on, watch_reason)
  values (p_page_id, p_status, p_searches, case when p_status = 'ready' then p_guide else '{}'::jsonb end, p_down_since,
    p_read_on, case when p_status = 'watching' then trim(p_watch_reason) end)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function agent_file_page_guide(uuid, text, jsonb, date, jsonb, date, text) from public, anon;
grant execute on function agent_file_page_guide(uuid, text, jsonb, date, jsonb, date, text) to authenticated;

-- Closes a guide after the four-week check, or one whose page recovered by
-- itself. A guide someone has started and not finished can't be closed.
create or replace function agent_close_page_guide(p_guide_id uuid, p_result text, p_positions jsonb default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  g page_guides;
begin
  if not is_assistant() then
    raise exception 'not allowed';
  end if;
  if p_result is null or p_result not in ('recovered', 'still_down', 'unclear') then
    raise exception 'result must be recovered, still_down or unclear';
  end if;
  select * into g from page_guides where id = p_guide_id for update;
  if not found or g.status = 'closed' then
    raise exception 'no open guide with that id';
  end if;
  if g.status = 'fixed' and g.check_on > current_date then
    raise exception 'too early: check this page on %', g.check_on;
  end if;
  if g.status = 'ready' and (cardinality(g.done_fixes) > 0 or g.published_at is not null) then
    raise exception 'someone has started this guide; leave it alone';
  end if;
  if g.status in ('ready', 'watching') and p_result <> 'recovered' then
    raise exception 'only a page that recovered can be closed before it is fixed';
  end if;
  update page_guides
  set status = 'closed', result = p_result, result_positions = p_positions, closed_at = now(), updated_at = now()
  where id = g.id;
end;
$$;
revoke all on function agent_close_page_guide(uuid, text, jsonb) from public, anon;
grant execute on function agent_close_page_guide(uuid, text, jsonb) to authenticated;

create or replace function agent_page_guides()
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not (is_assistant() or is_agency()) then
    raise exception 'not allowed';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(g) order by g.created_at) from page_guides g), '[]'::jsonb);
end;
$$;
revoke all on function agent_page_guides() from public, anon;
grant execute on function agent_page_guides() to authenticated;

-- ------------------------------------------------------ assistant: new pages
create or replace function agent_submit_page_idea(
  p_title text,
  p_keyword text,
  p_search_volume integer,
  p_offered_by text,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if not is_assistant() then
    raise exception 'not allowed';
  end if;
  if coalesce(trim(p_title), '') = '' or length(p_title) > 120 or coalesce(trim(p_keyword), '') = '' or length(p_keyword) > 120 then
    raise exception 'a page name and its search are required (120 characters at most)';
  end if;
  if coalesce(trim(p_offered_by), '') = '' then
    raise exception 'offered_by is required: only propose a page for something the practice offers';
  end if;
  if coalesce(trim(p_reason), '') = '' or length(p_reason) > 500 then
    raise exception 'reason must be 1 to 500 characters';
  end if;
  if (select count(*) from content_plan_items where content_type in ('service_page', 'who_we_serve_page') and status <> 'published') >= 10 then
    raise exception 'there are already 10 pages to create; wait until some are done';
  end if;
  -- Any status: an idea the practice finished or already has isn't proposed twice.
  if exists (select 1 from content_plan_items where lower(trim(keyword)) = lower(trim(p_keyword)))
    or exists (select 1 from pages where status <> 'archived' and lower(trim(focus_keyword)) = lower(trim(p_keyword))) then
    raise exception 'a page or an idea already aims at this search';
  end if;
  insert into content_plan_items (title, keyword, search_volume, content_type, status, priority, offered_by, source_note)
  values (trim(p_title), lower(trim(p_keyword)), p_search_volume, 'service_page', 'idea', 'medium', trim(p_offered_by), trim(p_reason))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function agent_submit_page_idea(text, text, integer, text, text) from public, anon;
grant execute on function agent_submit_page_idea(text, text, integer, text, text) to authenticated;
