-- Page Builder (Luke, approved 12/26/2026; plan in the knowledge base's
-- page-builder/plan.md). A page can be built from a copy framework
-- (src/designs/frameworks.ts) and a layout (src/designs/layouts.ts), with
-- style choices per section. Changes are saved as a draft and only reach
-- the live site when the owner publishes. Practices can create new pages,
-- but only for a search that passed the collision check.
--
-- Pages with no framework keep rendering with their existing design
-- (src/designs/site.ts), so nothing on a live site changes until someone
-- picks a framework.

-- 1. Page settings --------------------------------------------------------
alter table pages
  add column if not exists framework text,
  add column if not exists layout text,
  add column if not exists section_styles jsonb not null default '{}'::jsonb,
  -- 'problem' | 'goal' | 'approach': picks the recommended service framework.
  add column if not exists topic_kind text check (topic_kind in ('problem', 'goal', 'approach')),
  -- True for pages a practice created in the Page Builder. Until such a page
  -- is first published (status 'placeholder'), its owner may set its
  -- headline, Google title and snippet; after that they lock like every
  -- other page's (enforce_content_permission below).
  add column if not exists created_in_builder boolean not null default false,
  add column if not exists first_published_at timestamptz;

-- 2. Counselor core facts (edited in Counselor settings, the single source)
-- Existing fields are reused: credentials (license type), license_number,
-- education (free text, kept as a fallback), professional_title,
-- modalities (approaches), specialties, session_rate_usd,
-- telehealth_available, availability_status.
alter table pages
  add column if not exists license_state text,
  add column if not exists school text,
  add column if not exists trainings text[] not null default '{}',
  add column if not exists ages text[] not null default '{}',
  add column if not exists in_person boolean not null default true;

-- 3. Drafts: what a page will look like once published --------------------
create table if not exists page_drafts (
  page_id uuid primary key references pages(id) on delete cascade,
  framework text,
  layout text,
  section_styles jsonb not null default '{}'::jsonb,
  topic_kind text,
  -- { "<block_key>": value, ... } for every block the draft sets.
  blocks jsonb not null default '{}'::jsonb,
  -- Search fields, only honored for unpublished builder pages.
  h1 text,
  meta_title text,
  meta_description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table page_drafts enable row level security;

drop policy if exists "editors manage page drafts" on page_drafts;
create policy "editors manage page drafts" on page_drafts
  for all using (is_agency() or is_owner() or can_edit_page_blocks(page_id))
  with check (is_agency() or is_owner() or can_edit_page_blocks(page_id));

-- 4. Search checks: the collision check's results, cached 30 days ---------
-- Written only by the check-page-target function (service role). Readable
-- by the practice so the builder can show past checks without paying for
-- Mangools again.
create table if not exists page_target_checks (
  id bigint generated always as identity primary key,
  search text not null,
  search_norm text not null,
  monthly_searches integer,
  difficulty integer,
  result text not null check (result in ('ok', 'low_demand', 'collision', 'overlap')),
  -- The page it collides with, and how (for the blocked message).
  conflict_page_id uuid references pages(id) on delete set null,
  conflict_search text,
  shared_results integer,
  related jsonb not null default '[]'::jsonb,
  suggestions jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now(),
  checked_by uuid references auth.users(id) on delete set null
);

create index if not exists page_target_checks_norm on page_target_checks (search_norm, checked_at desc);

alter table page_target_checks enable row level security;

drop policy if exists "editors read page target checks" on page_target_checks;
create policy "editors read page target checks" on page_target_checks
  for select using (is_agency() or is_owner());

-- A search is cleared for a new page when its latest check (within 30
-- days) passed or only warned about low demand.
create or replace function page_target_cleared(p_search text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((
    select result in ('ok', 'low_demand')
    from page_target_checks
    where search_norm = lower(regexp_replace(trim(p_search), '\s+', ' ', 'g'))
      and checked_at > now() - interval '30 days'
    order by checked_at desc
    limit 1
  ), false);
$$;

-- 5. Creating a page -------------------------------------------------------
-- Owners (and TMC) create pages only through here, and only for a search
-- that passed the collision check. The page starts unpublished.
create or replace function builder_create_page(
  p_title text,
  p_slug text,
  p_page_type text,
  p_search text,
  p_topic_kind text,
  p_framework text,
  p_layout text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not (is_owner() or is_agency()) then
    raise exception 'Only the practice owner can create pages.';
  end if;
  if p_page_type not in ('Service Hub', 'Counselor Profile') then
    raise exception 'The Page Builder creates service and counselor pages.';
  end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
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
  if not page_target_cleared(p_search) then
    raise exception 'Check this search first. Each new page needs a search that does not collide with another page.';
  end if;

  insert into pages (title, slug, page_type, status, focus_keyword, topic_kind, framework, layout,
                     created_in_builder, nav_placement, nav_order)
  values (p_title, p_slug, p_page_type, 'placeholder', trim(p_search), p_topic_kind, p_framework, p_layout,
          true, 'none', 999)
  returning id into v_id;
  return v_id;
end;
$$;

grant execute on function builder_create_page(text, text, text, text, text, text, text) to authenticated;

-- 5b. Published versions (for "Bring back") ---------------------------------
-- One row per publish: what was live just before it. Bring back copies the
-- current words into a draft first (approved wording: "Your current words
-- are saved as a draft first"), then puts the old version live.
create table if not exists page_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references pages(id) on delete cascade,
  framework text,
  layout text,
  section_styles jsonb not null default '{}',
  topic_kind text,
  blocks jsonb not null default '{}',
  h1 text,
  meta_title text,
  meta_description text,
  published_at timestamptz not null default now(),
  published_by uuid
);
create index if not exists page_versions_page_idx on page_versions (page_id, published_at desc);
alter table page_versions enable row level security;
drop policy if exists "editors read page versions" on page_versions;
create policy "editors read page versions" on page_versions
  for select to authenticated using (can_edit_page_blocks(page_id));
drop policy if exists "editors add page versions" on page_versions;
create policy "editors add page versions" on page_versions
  for insert to authenticated with check (can_edit_page_blocks(page_id));

create or replace function bring_back_page_version(p_version_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v page_versions;
  p pages;
begin
  select * into v from page_versions where id = p_version_id;
  if not found then
    raise exception 'That version no longer exists.';
  end if;
  select * into p from pages where id = v.page_id;

  -- Current words become a draft (replacing any older draft).
  insert into page_drafts (page_id, framework, layout, section_styles, topic_kind, blocks, h1, meta_title, meta_description, updated_by)
  select p.id, p.framework, p.layout, p.section_styles, p.topic_kind,
    coalesce((select jsonb_object_agg(block_key, value) from content_blocks where page_id = p.id), '{}'::jsonb),
    p.h1, p.meta_title, p.meta_description, auth.uid()
  on conflict (page_id) do update set
    framework = excluded.framework, layout = excluded.layout, section_styles = excluded.section_styles,
    topic_kind = excluded.topic_kind, blocks = excluded.blocks, h1 = excluded.h1,
    meta_title = excluded.meta_title, meta_description = excluded.meta_description,
    updated_at = now(), updated_by = excluded.updated_by;

  -- The old version goes live. Keys it doesn't have are removed, so the page
  -- matches exactly what was published then.
  delete from content_blocks where page_id = p.id and not (v.blocks ? block_key);
  insert into content_blocks (page_id, block_key, value)
  select p.id, key, value from jsonb_each(v.blocks)
  on conflict (page_id, block_key) do update set value = excluded.value;

  -- Search fields stay as they are (they're locked once a page is live).
  update pages set
    framework = v.framework,
    layout = v.layout,
    section_styles = v.section_styles,
    topic_kind = v.topic_kind,
    date_modified = now()::date
  where id = p.id;
end;
$$;

grant execute on function bring_back_page_version(uuid) to authenticated;

-- 6. Publishing a draft ----------------------------------------------------
-- Runs as the caller, so the normal rules apply (content_blocks policies,
-- enforce_content_permission). Saves the blocks (history is kept by the
-- 0101 triggers), the framework, layout and styles, and, for an
-- unpublished builder page, its search fields; then marks it published.
create or replace function publish_page_draft(p_page_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  d page_drafts;
  k text;
  v jsonb;
  p pages;
begin
  select * into d from page_drafts where page_id = p_page_id;
  if not found then
    raise exception 'There is no draft to publish.';
  end if;
  select * into p from pages where id = p_page_id;

  -- Keep what's live now, so "Bring back the last version" always works.
  if p.status <> 'placeholder' then
    insert into page_versions (page_id, framework, layout, section_styles, topic_kind, blocks, h1, meta_title, meta_description, published_by)
    select p.id, p.framework, p.layout, p.section_styles, p.topic_kind,
      coalesce((select jsonb_object_agg(block_key, value) from content_blocks where page_id = p.id), '{}'::jsonb),
      p.h1, p.meta_title, p.meta_description, auth.uid();
  end if;

  for k, v in select key, value from jsonb_each(d.blocks) loop
    if v is null or v = 'null'::jsonb or v = '""'::jsonb or v = '[]'::jsonb then
      delete from content_blocks where page_id = p_page_id and block_key = k;
    else
      insert into content_blocks (page_id, block_key, value)
      values (p_page_id, k, v)
      on conflict (page_id, block_key) do update set value = excluded.value;
    end if;
  end loop;

  -- Only the owner (or TMC) switches a page's framework, layout or styles
  -- (Luke, 12/26/2026). A counselor publishing words on their own page
  -- keeps the page's current ones.
  if not (is_owner() or is_agency()) and (
    d.framework is distinct from p.framework
    or d.layout is distinct from p.layout
    or d.section_styles is distinct from p.section_styles
  ) then
    raise exception 'Only the practice owner can change a page''s framework or layout.';
  end if;

  update pages set
    framework = coalesce(d.framework, framework),
    layout = coalesce(d.layout, layout),
    section_styles = d.section_styles,
    topic_kind = coalesce(d.topic_kind, topic_kind),
    h1 = case when p.created_in_builder and p.status = 'placeholder' then coalesce(d.h1, h1) else h1 end,
    meta_title = case when p.created_in_builder and p.status = 'placeholder' then coalesce(d.meta_title, meta_title) else meta_title end,
    meta_description = case when p.created_in_builder and p.status = 'placeholder' then coalesce(d.meta_description, meta_description) else meta_description end,
    status = case when status = 'placeholder' then 'content-complete' else status end,
    first_published_at = case when status = 'placeholder' then now() else first_published_at end,
    date_modified = now()::date
  where id = p_page_id;

  delete from page_drafts where page_id = p_page_id;
end;
$$;

grant execute on function publish_page_draft(uuid) to authenticated;

-- 7. The locked fields, updated ---------------------------------------------
-- Same as 0064, plus:
--   * an owner may set h1 / meta_title / meta_description on their own
--     builder page until it is first published;
--   * focus_keyword can only change to a search that passed the check;
--   * a linked counselor may update their own core facts (Counselor
--     settings is the single source for them).
create or replace function enforce_content_permission()
returns trigger
language plpgsql
as $function$
declare
  tier text;
  builder_draft boolean;
begin
  if new.page_type = 'Blog Post' then
    return new;
  end if;

  if is_agency() then
    return new;
  end if;

  if exists (
    select 1 from admin_users
    where id = auth.uid() and role = 'staff' and status = 'active' and linked_counselor_page_id = old.id
  ) then
    if (to_jsonb(new)
        - 'availability_status' - 'telehealth_available' - 'modalities'
        - 'license_number' - 'education' - 'professional_title'
        - 'license_state' - 'school' - 'trainings' - 'ages' - 'in_person' - 'specialties'
        - 'hero_subhead' - 'hero_headline'
        - 'storybrand_problem' - 'storybrand_guide_empathy' - 'storybrand_pitch'
        - 'storybrand_pitch_label' - 'storybrand_success' - 'storybrand_failure'
        - 'updated_at' - 'date_modified')
      is distinct from (to_jsonb(old)
        - 'availability_status' - 'telehealth_available' - 'modalities'
        - 'license_number' - 'education' - 'professional_title'
        - 'license_state' - 'school' - 'trainings' - 'ages' - 'in_person' - 'specialties'
        - 'hero_subhead' - 'hero_headline'
        - 'storybrand_problem' - 'storybrand_guide_empathy' - 'storybrand_pitch'
        - 'storybrand_pitch_label' - 'storybrand_success' - 'storybrand_failure'
        - 'updated_at' - 'date_modified')
    then
      raise exception 'Counselors can change their own facts in Counselor settings and the words on their own page.';
    end if;
    return new;
  end if;

  builder_draft := old.created_in_builder and old.status = 'placeholder' and is_owner();

  if new.focus_keyword is distinct from old.focus_keyword then
    if not (builder_draft and page_target_cleared(new.focus_keyword)) then
      raise exception 'A page''s main search changes only through the search check in the Page Builder.';
    end if;
  end if;

  if (new.h1 is distinct from old.h1
      or new.meta_title is distinct from old.meta_title
      or new.meta_description is distinct from old.meta_description)
    and not builder_draft
  then
    raise exception 'The headline, Google title and snippet are locked once a page is live, so it keeps its place on Google. Therapy Marketing Co. can change them for you.';
  end if;

  if new.hero_subhead is distinct from old.hero_subhead
    or new.hero_headline is distinct from old.hero_headline
    or new.copy is distinct from old.copy
    or new.images is distinct from old.images
    or new.hero_style is distinct from old.hero_style
    or new.hero_overlay_color is distinct from old.hero_overlay_color
    or new.hero_overlay_opacity is distinct from old.hero_overlay_opacity
    or new.hero_image_focal_y is distinct from old.hero_image_focal_y
    or new.storybrand_problem is distinct from old.storybrand_problem
    or new.storybrand_guide_empathy is distinct from old.storybrand_guide_empathy
    or new.storybrand_pitch is distinct from old.storybrand_pitch
    or new.storybrand_pitch_label is distinct from old.storybrand_pitch_label
    or new.storybrand_success is distinct from old.storybrand_success
    or new.storybrand_failure is distinct from old.storybrand_failure
    or new.value_add_items is distinct from old.value_add_items
    or new.guide_authority_stats is distinct from old.guide_authority_stats
    or new.brandscript_one_liner is distinct from old.brandscript_one_liner
    or new.brandscript_teaser is distinct from old.brandscript_teaser
    or new.brandscript_full is distinct from old.brandscript_full
    or new.brandscript_video_url is distinct from old.brandscript_video_url
    or new.local_area_detail is distinct from old.local_area_detail
  then
    select content_permission_level into tier from business limit 1;
    if tier is distinct from 'full' then
      raise exception 'This part of the page is locked on your plan. Therapy Marketing Co. can change it for you.';
    end if;
  end if;

  return new;
end;
$function$;
