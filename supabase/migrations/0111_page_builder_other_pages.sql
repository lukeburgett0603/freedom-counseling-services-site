-- Page Builder for the other page kinds (Luke, approved 12/28/2026; plan in
-- the knowledge base's page-builder/other-pages-plan.md). Additive: nothing
-- on a live site changes until someone picks a framework.
--
-- 1. Location pages store why the place has a page and its state, so "in
--    person or online" comes from license states, never from typed text.
-- 2. Owners can create a location page, for a searched place with a real
--    reason behind it.

alter table pages
  add column if not exists location_reason text check (location_reason in ('office', 'drive', 'online')),
  -- The state in plain words, e.g. 'Kentucky'.
  add column if not exists location_state text;

-- New parameters have defaults, so the older seven-argument call still works.
-- The old version is dropped because two versions would make that call
-- ambiguous.
drop function if exists builder_create_page(text, text, text, text, text, text, text);

create or replace function builder_create_page(
  p_title text,
  p_slug text,
  p_page_type text,
  p_search text,
  p_topic_kind text,
  p_framework text,
  p_layout text,
  p_place text default null,
  p_state text default null,
  p_reason text default null,
  p_local_fact text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  -- coalesce: with no matching login these can be null, and "not null" would let the call through.
  if not (coalesce(is_owner(), false) or coalesce(is_agency(), false)) then
    raise exception 'Only the practice owner can create pages.';
  end if;
  if p_page_type is null or p_page_type not in ('Service Hub', 'Counselor Profile', 'Service Area') then
    raise exception 'The Page Builder creates service, counselor and location pages.';
  end if;
  if p_page_type = 'Service Area' then
    if coalesce(trim(p_place), '') = '' or coalesce(trim(p_state), '') = '' then
      raise exception 'Say which place this page is for, and its state.';
    end if;
    if p_reason is null or p_reason not in ('office', 'drive', 'online') then
      raise exception 'Pick what is true about serving this place. Google wants a real reason for a page like this.';
    end if;
    if coalesce(trim(p_local_fact), '') = '' then
      raise exception 'Add one thing that is true only in this place.';
    end if;
    if exists (
      select 1 from pages
      where page_type = 'Service Area' and status <> 'archived'
        and lower(trim(split_part(area_served_name, ',', 1))) = lower(trim(split_part(p_place, ',', 1)))
        and (location_state is null or lower(location_state) = lower(trim(p_state)))
    ) then
      raise exception 'You already have a page for this place. Improve that page instead.';
    end if;
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'The page address can only use lowercase letters, numbers and dashes.';
  end if;
  if exists (select 1 from pages where slug = p_slug) then
    raise exception 'Another page already uses the address /%/.', p_slug;
  end if;
  if exists (
    select 1 from pages
    where status <> 'archived'
      and lower(regexp_replace(trim(focus_keyword), '\s+', ' ', 'g')) = lower(regexp_replace(trim(p_search), '\s+', ' ', 'g'))
  ) then
    raise exception 'Another page already aims at this search. Improve that page instead, or pick a narrower search.';
  end if;
  if not coalesce(page_target_cleared(p_search), false) then
    raise exception 'Check this search first. Each new page needs a search that does not collide with another page.';
  end if;

  insert into pages (title, slug, page_type, status, focus_keyword, topic_kind, framework, layout,
                     created_in_builder, nav_placement, nav_order,
                     area_served_name, location_state, location_reason, parent_page_id)
  values (p_title, p_slug, p_page_type, 'placeholder', trim(p_search), p_topic_kind, p_framework, p_layout,
          true, 'none', 999,
          case when p_page_type = 'Service Area' then trim(p_place) end,
          case when p_page_type = 'Service Area' then trim(p_state) end,
          case when p_page_type = 'Service Area' then p_reason end,
          case when p_page_type = 'Service Area' then
            (select id from pages where page_type = 'Service Areas Overview' and status <> 'archived' order by nav_order limit 1) end)
  returning id into v_id;

  -- The one thing that's true only there becomes the start of the page.
  if p_page_type = 'Service Area' then
    insert into page_drafts (page_id, framework, layout, blocks, updated_by)
    values (v_id, p_framework, p_layout, jsonb_build_object('local.body', trim(p_local_fact)), auth.uid());
  end if;
  return v_id;
end;
$$;

revoke execute on function builder_create_page(text, text, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function builder_create_page(text, text, text, text, text, text, text, text, text, text, text) to authenticated;
