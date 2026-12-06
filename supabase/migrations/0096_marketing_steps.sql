-- "Your next marketing step", phase 1 (2026-12-06; plan:
-- Counselor Marking Co./next-marketing-step/plan.md).
--
-- The steps themselves live in code (supabase/functions/_shared/
-- marketingSteps.ts). This table only remembers what the practice did with
-- a step: done (with when, so recurring steps come back), snoozed ("Not
-- now", 7 days), or not applicable ("Doesn't apply to us").
--
-- step_key is unique and already carries any scope, e.g.
-- 'gbp-main-category', 'pt-profile@<counselor page id>',
-- 'move:p-<partner id>'. counselor_page_id is set for a counselor's own
-- steps so a counselor login can manage them (same rule as their
-- inquiries, 0073). Holds no client information.

create table marketing_step_status (
  id uuid primary key default gen_random_uuid(),
  step_key text not null unique check (char_length(step_key) <= 200),
  counselor_page_id uuid references pages(id) on delete cascade,
  status text not null check (status in ('done', 'snoozed', 'not_applicable')),
  snoozed_until date,
  done_at timestamptz,
  done_by uuid references auth.users(id) on delete set null,
  note text check (note is null or char_length(note) <= 500),
  updated_at timestamptz not null default now()
);
create index marketing_step_status_counselor_idx on marketing_step_status (counselor_page_id) where counselor_page_id is not null;

alter table marketing_step_status enable row level security;

-- Owners and the agency: everything.
create policy "admin can read marketing steps" on marketing_step_status
  for select using (is_owner() or is_agency());
create policy "admin can add marketing steps" on marketing_step_status
  for insert with check (is_owner() or is_agency());
create policy "admin can update marketing steps" on marketing_step_status
  for update using (is_owner() or is_agency()) with check (is_owner() or is_agency());
create policy "admin can delete marketing steps" on marketing_step_status
  for delete using (is_owner() or is_agency());

-- A counselor: reads the practice's steps and their own, and manages only
-- their own.
create policy "counselor can read practice and own marketing steps" on marketing_step_status
  for select using (
    linked_counselor_page_id() is not null
    and (counselor_page_id is null or counselor_page_id = linked_counselor_page_id())
  );
create policy "counselor can add own marketing steps" on marketing_step_status
  for insert with check (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id());
create policy "counselor can update own marketing steps" on marketing_step_status
  for update using (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id())
  with check (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id());
create policy "counselor can delete own marketing steps" on marketing_step_status
  for delete using (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id());

grant select, insert, update, delete on marketing_step_status to authenticated;
