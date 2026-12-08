-- Version history for the words on every page, with Restore (Luke,
-- 2026-12-08). Practices save their own words since 0099, so a careful,
-- approved page can now be rewritten in one save. This keeps every saved
-- version of each section, so anyone who can edit a page can see what it
-- said before, who changed it, and put it back.
--
-- What's kept, per page and section:
--   * a designed page's blocks (content_blocks, section "block:<key>");
--   * an older layout's word fields on `pages` (section = the column name):
--     hero_subhead, the storybrand_* fields, copy, plan_steps, faqs,
--     concerns. The headline, Google snippet and main search aren't here:
--     only Therapy Marketing Co. changes them.
-- Each row is the section's value AFTER a save (null = the section was
-- cleared). The current words are copied in once as the starting version,
-- so the first edit after this migration can be undone too. The newest 30
-- versions per section are kept.
--
-- Writes happen only through the triggers below (no insert/update/delete
-- policies). Restoring goes through restore_page_words(), which runs as
-- the caller, so the same edit rules apply as for a normal save
-- (content_blocks policies, 0099; enforce_content_permission on pages).

create table page_word_versions (
  id bigint generated always as identity primary key,
  page_id uuid not null references pages(id) on delete cascade,
  section text not null,
  value jsonb,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id) on delete set null,
  -- The role at the time ('owner', 'staff', 'agency', 'assistant'), or
  -- null for a setup script or the starting copy. Never a name.
  changed_by_role text,
  is_starting_copy boolean not null default false
);

create index page_word_versions_page on page_word_versions (page_id, section, changed_at desc);

alter table page_word_versions enable row level security;

-- Who can read a page's history: whoever can edit its words, plus the
-- practice owner even on the 'restricted' tier (so they can see what
-- changed). Staff only for their own linked page.
create policy "editors can read page word history" on page_word_versions
  for select using (is_agency() or is_owner() or can_edit_page_blocks(page_id));

create or replace function page_words_record(p_page_id uuid, p_section text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  select role into v_role from admin_users where id = auth.uid();
  insert into page_word_versions (page_id, section, value, changed_by, changed_by_role)
  values (p_page_id, p_section, p_value, auth.uid(), v_role);
  -- Keep the newest 30 per section.
  delete from page_word_versions
  where page_id = p_page_id and section = p_section
    and id not in (
      select id from page_word_versions
      where page_id = p_page_id and section = p_section
      order by changed_at desc, id desc
      limit 30
    );
end;
$$;

revoke all on function page_words_record(uuid, text, jsonb) from public, anon, authenticated;

create or replace function content_blocks_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    -- Not when the whole page is being deleted (cascade).
    if exists (select 1 from pages where id = old.page_id) then
      perform page_words_record(old.page_id, 'block:' || old.block_key, null);
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and new.value is not distinct from old.value then
    return new;
  end if;
  perform page_words_record(new.page_id, 'block:' || new.block_key, new.value);
  return new;
end;
$$;

create trigger content_blocks_history
  after insert or update or delete on content_blocks
  for each row execute function content_blocks_history();

create or replace function pages_words_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
  f text;
begin
  foreach f in array array['hero_subhead', 'storybrand_problem', 'storybrand_guide_empathy', 'storybrand_pitch',
    'storybrand_success', 'storybrand_failure', 'copy', 'plan_steps', 'faqs', 'concerns'] loop
    if n ? f and (o -> f) is distinct from (n -> f) then
      perform page_words_record(new.id, f, nullif(n -> f, 'null'::jsonb));
    end if;
  end loop;
  return new;
end;
$$;

create trigger pages_words_history
  after update on pages
  for each row execute function pages_words_history();

-- Starting copy: today's words, so the first change can be undone.
insert into page_word_versions (page_id, section, value, is_starting_copy)
select page_id, 'block:' || block_key, value, true from content_blocks;

insert into page_word_versions (page_id, section, value, is_starting_copy)
select p.id, kv.key, kv.value, true
from pages p
cross join lateral jsonb_each(to_jsonb(p)) kv
where kv.key in ('hero_subhead', 'storybrand_problem', 'storybrand_guide_empathy', 'storybrand_pitch',
    'storybrand_success', 'storybrand_failure', 'copy', 'plan_steps', 'faqs', 'concerns')
  and kv.value is not null and kv.value <> 'null'::jsonb and kv.value <> '""'::jsonb and kv.value <> '[]'::jsonb;

-- Put a saved version back. Runs as the caller: a person who can't edit
-- this page gets the same refusal as a normal save.
create or replace function restore_page_words(p_version_id bigint)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v page_word_versions%rowtype;
  k text;
  n int;
begin
  select * into v from page_word_versions where id = p_version_id;
  if not found then
    raise exception 'That version was not found, or you can''t see it.';
  end if;

  if v.section like 'block:%' then
    k := substr(v.section, 7);
    if v.value is null then
      delete from content_blocks where page_id = v.page_id and block_key = k;
    else
      insert into content_blocks (page_id, block_key, value) values (v.page_id, k, v.value)
      on conflict (page_id, block_key) do update set value = excluded.value;
    end if;
    -- RLS hides a refused write instead of raising; check it went through.
    if v.value is not null and not exists (
      select 1 from content_blocks where page_id = v.page_id and block_key = k and value = v.value
    ) then
      raise exception 'You can''t change the words on this page.';
    end if;
    return;
  end if;

  if v.section in ('plan_steps', 'faqs', 'concerns') then
    execute format('update pages set %I = $1 where id = $2', v.section)
      using coalesce(v.value, '[]'::jsonb), v.page_id;
  elsif v.section in ('hero_subhead', 'storybrand_problem', 'storybrand_guide_empathy', 'storybrand_pitch',
      'storybrand_success', 'storybrand_failure', 'copy') then
    execute format('update pages set %I = $1 where id = $2', v.section)
      using v.value #>> '{}', v.page_id;
  else
    raise exception 'That section can''t be restored here.';
  end if;
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'You can''t change the words on this page.';
  end if;
end;
$$;

revoke all on function restore_page_words(bigint) from public, anon;
grant execute on function restore_page_words(bigint) to authenticated;
