-- Practices change their own words (Luke, 2026-12-08). Approving every
-- wording change by hand doesn't scale, so:
--   * Every practice owner can edit the words on their pages directly,
--     on every plan: content_permission_level now defaults to 'full', and
--     existing practices move to 'full'.
--   * A counselor can edit the words on their own profile page's designed
--     layout (content_blocks), like they already can for its older fields
--     (enforce_content_permission's linked-counselor branch, 0064).
-- Still protected on every plan, unchanged: the page headline (h1), the
-- Google snippet (meta_description) and the main search (focus_keyword),
-- which Therapy Marketing Co. and the growth agents look after. The
-- agents now watch for word changes that hurt a page's ranking and
-- suggest fixes instead (tmc-growth-agents, search doctor).

alter table business alter column content_permission_level set default 'full';
update business set content_permission_level = 'full' where content_permission_level is distinct from 'full';

-- Unchanged rule (0078), new default: the agency, and owners while the
-- practice is on 'full' (now every practice). Setting a practice back
-- to 'restricted' still turns its owner's direct editing off.
create or replace function can_edit_content_blocks()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select is_agency()
    or (is_owner() and exists (select 1 from business where content_permission_level = 'full'));
$$;

-- Plus a counselor, for their own linked page only.
create or replace function can_edit_page_blocks(p_page_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select can_edit_content_blocks()
    or exists (
      select 1 from admin_users
      where id = auth.uid() and role = 'staff' and status = 'active'
        and linked_counselor_page_id = p_page_id
    );
$$;

drop policy if exists "editors can insert content blocks" on content_blocks;
drop policy if exists "editors can update content blocks" on content_blocks;
drop policy if exists "editors can delete content blocks" on content_blocks;

create policy "editors can insert content blocks" on content_blocks
  for insert with check (can_edit_page_blocks(page_id));
create policy "editors can update content blocks" on content_blocks
  for update using (can_edit_page_blocks(page_id)) with check (can_edit_page_blocks(page_id));
create policy "editors can delete content blocks" on content_blocks
  for delete using (can_edit_page_blocks(page_id));
