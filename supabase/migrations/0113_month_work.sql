-- "What we found and did" (approved by Luke 01/02/2027, Done for You only;
-- plan: Counselor Marking Co./platform-ux/screens/monthly-report/). The
-- second tab on Monthly report reads what the platform already keeps. This
-- adds the four things it didn't keep:
--
--   * page_guides.fixed_by_role: who made a page fix ('agency', 'owner',
--     'staff'). A role, never a name.
--   * agent_file_page_guide() keeps the day a slip was first found when the
--     same slip is filed again, so a past month never loses a row.
--   * approved_page_changes(): the approved title, description and wording
--     changes, for the owner. The Suggestions screen stays TMC's: this
--     returns no notes, reasons or names.
--   * report_items: two kinds of facts the agents already check and only
--     kept in their own records. 'maps' = the practice's spot on Google
--     Maps changed. 'after' = where a page sits about four weeks after an
--     approved change. Numbers and searches only; the screen writes the
--     sentences, so no text from an agent reaches a practice unread.

alter table page_guides add column if not exists fixed_by_role text;

create or replace function page_guides_fixed_by()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'fixed' and old.status is distinct from 'fixed' then
    new.fixed_by_role := (select role from admin_users where id = auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function page_guides_fixed_by() from public, anon, authenticated;
drop trigger if exists page_guides_fixed_by on page_guides;
create trigger page_guides_fixed_by before update on page_guides
  for each row execute function page_guides_fixed_by();

-- Same as 0112, plus created_at.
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

  insert into page_guides (page_id, status, searches, guide, down_since, read_on, watch_reason, created_at)
  values (p_page_id, p_status, p_searches, case when p_status = 'ready' then p_guide else '{}'::jsonb end, p_down_since,
    p_read_on, case when p_status = 'watching' then trim(p_watch_reason) end,
    -- The same slip, filed again: keep the day it was first found.
    case when old.down_since = p_down_since then old.created_at else now() end)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function agent_file_page_guide(uuid, text, jsonb, date, jsonb, date, text) from public, anon;
grant execute on function agent_file_page_guide(uuid, text, jsonb, date, jsonb, date, text) to authenticated;

-- ------------------------------------------------- approved changes, by month
create or replace function approved_page_changes(p_from timestamptz, p_to timestamptz)
returns table (id uuid, page_id uuid, page_title text, field_name text, new_text text, approved_at timestamptz, will_check boolean)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not (is_owner() or is_agency()) then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.page_id, p.title, s.field_name,
      -- The words people see on Google; longer page wording isn't repeated.
      case when s.field_name in ('meta_title', 'meta_description', 'h1') then s.suggested_value end,
      s.reviewed_at,
      -- The agents come back to their own changes, not to ones people sent in.
      exists (select 1 from admin_users a where a.id = s.submitted_by and a.role = 'assistant')
    from content_suggestions s
    join pages p on p.id = s.page_id
    where s.status = 'approved' and s.reviewed_at >= p_from and s.reviewed_at < p_to
      -- The main search a page is for is our own setting, not a change.
      and s.field_name <> 'focus_keyword'
    order by s.reviewed_at desc
    limit 300;
end;
$$;
revoke all on function approved_page_changes(timestamptz, timestamptz) from public, anon;
grant execute on function approved_page_changes(timestamptz, timestamptz) to authenticated;

-- ------------------------------------------------- facts the agents checked
create table report_items (
  item_key text primary key check (char_length(item_key) between 1 and 300),
  kind text not null check (kind in ('maps', 'after')),
  happened_on date not null,
  search text not null check (char_length(search) between 1 and 120),
  -- The spot before and now; null = not shown (Maps) or not in the first 100.
  was integer check (was between 1 and 100),
  now_at integer check (now_at between 1 and 100),
  -- maps: where the search was made from
  place text check (char_length(place) <= 80),
  -- after: the approved change that was checked
  suggestion_id uuid references content_suggestions(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'maps' and place is not null and suggestion_id is null) or (kind = 'after' and suggestion_id is not null and place is null))
);
create index report_items_day_idx on report_items (happened_on);

alter table report_items enable row level security;
create policy "owner and agency can read report items" on report_items
  for select using (is_owner() or is_agency());
create policy "agency can delete report items" on report_items
  for delete using (is_agency());
revoke all on report_items from anon, authenticated;
grant select, delete on report_items to authenticated;

-- The assistant's only way in. Filing the same fact twice updates it.
create or replace function agent_file_report_item(
  p_kind text,
  p_happened_on date,
  p_search text,
  p_was integer,
  p_now integer,
  p_place text default null,
  p_suggestion_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  s content_suggestions;
  k text;
begin
  if not is_assistant() then
    raise exception 'not allowed';
  end if;
  if p_kind is null or p_kind not in ('maps', 'after') then
    raise exception 'kind must be maps or after';
  end if;
  if coalesce(trim(p_search), '') = '' then
    raise exception 'search is required';
  end if;
  if p_happened_on is null or p_happened_on > current_date + 1 or p_happened_on < current_date - 120 then
    raise exception 'happened_on must be a day in the last 120 days';
  end if;
  if p_kind = 'maps' then
    if coalesce(trim(p_place), '') = '' or p_was is not distinct from p_now then
      raise exception 'a maps item needs a place and a spot that changed';
    end if;
    k := 'maps:' || p_happened_on || ':' || lower(trim(p_place)) || ':' || lower(trim(p_search));
  else
    select * into s from content_suggestions where id = p_suggestion_id;
    if not found or s.status <> 'approved' or s.reviewed_at is null then
      raise exception 'an after item needs an approved suggestion';
    end if;
    if p_happened_on < s.reviewed_at::date + 20 then
      raise exception 'too early: Google needs about four weeks';
    end if;
    k := 'after:' || p_suggestion_id;
  end if;
  insert into report_items (item_key, kind, happened_on, search, was, now_at, place, suggestion_id)
  values (k, p_kind, p_happened_on, lower(trim(p_search)), p_was, p_now,
    case when p_kind = 'maps' then trim(p_place) end, case when p_kind = 'after' then p_suggestion_id end)
  on conflict (item_key) do update
    set happened_on = excluded.happened_on, search = excluded.search, was = excluded.was, now_at = excluded.now_at;
  return k;
end;
$$;
revoke all on function agent_file_report_item(text, date, text, integer, integer, text, uuid) from public, anon;
grant execute on function agent_file_report_item(text, date, text, integer, integer, text, uuid) to authenticated;
