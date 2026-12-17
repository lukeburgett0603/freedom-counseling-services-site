-- The Fill Plan (Luke, 2026-12-17; plan: Counselor Marking Co./fill-plan/
-- plan.md): what it takes to fill the open spots. The math is in code
-- (supabase/functions/_shared/fillPlan.ts). Needs 0103's name-free counts.
-- Numbers only: nothing here identifies a client.

-- What the practice (scope 'practice') or a counselor (scope = their page
-- id) told us. In its own table because `business` is publicly readable.
create table fill_plan (
  scope text primary key,
  counselor_page_id uuid references pages(id) on delete cascade,
  goal_months integer not null default 6 check (goal_months in (3, 6, 9, 12)),
  -- "About how many clients finish in a usual month?" Null: not asked yet.
  finish_per_month numeric(5, 1) check (finish_per_month between 0 and 100),
  -- Their starting guess, in percent, until there are enough inquiries.
  booking_guess integer check (booking_guess between 5 and 100),
  updated_at timestamptz not null default now(),
  check (scope = coalesce(counselor_page_id::text, 'practice'))
);
alter table fill_plan enable row level security;

create policy "admin manages fill plans" on fill_plan
  for all using (is_owner() or is_agency()) with check (is_owner() or is_agency());
create policy "counselor manages own fill plan" on fill_plan
  for all using (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id())
  with check (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id());
grant select, insert, update, delete on fill_plan to authenticated;

-- One row each time someone presses the minus button on Caseload: the day
-- and the counselor, nothing about the client. Undo removes the row.
create table caseload_finishes (
  id uuid primary key default gen_random_uuid(),
  counselor_page_id uuid not null references pages(id) on delete cascade,
  finished_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index caseload_finishes_day_idx on caseload_finishes (finished_on);
alter table caseload_finishes enable row level security;

create policy "admin manages caseload finishes" on caseload_finishes
  for all using (is_owner() or is_agency()) with check (is_owner() or is_agency());
create policy "counselor manages own caseload finishes" on caseload_finishes
  for all using (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id())
  with check (linked_counselor_page_id() is not null and counselor_page_id = linked_counselor_page_id());
grant select, insert, delete on caseload_finishes to authenticated;
