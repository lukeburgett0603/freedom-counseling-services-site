-- "Your next marketing step", phase 3: Done for You (2026-12-06; plan:
-- Counselor Marking Co./next-marketing-step/plan.md, section 6).
--
--   * business.service_plan: 'self_guided' (the practice does the marketing)
--     or 'done_for_you' (Therapy Marketing Co. does most of it). Only the
--     agency changes it; a trigger blocks anyone else who is signed in.
--     On Done for You, library steps marked for the agency show to the
--     practice as "What we're doing", and their own card keeps only what
--     truly needs them.
--   * marketing_custom_steps: steps that aren't in the shared library,
--     filed by the agency (active right away) or by the TMC Assistant
--     (proposed; the agency approves or dismisses each one). What anyone
--     does with a step still lives in marketing_step_status, under the key
--     'custom:<id>', so Today and the plan page treat them like library steps.
--     Owner 'agency' = we do it; 'practice' = it needs them. Holds no client
--     information (write steps about the practice, never about a client).
--   * agent_submit_step(): the assistant's only way to file a step. Always
--     'proposed'; at most 10 proposed at a time; never two with the same title.
--   * agent_marketing_steps(): what the assistant may read back: the plan,
--     its own filed steps and what happened to them, and every step's status
--     row (keys, status and dates only).

alter table business add column if not exists service_plan text not null default 'self_guided'
  check (service_plan in ('self_guided', 'done_for_you'));

create or replace function guard_service_plan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Signed-in users other than the agency can't change it. Direct database
  -- work (migrations, the service role) has no auth.uid() and is allowed.
  if new.service_plan is distinct from old.service_plan and auth.uid() is not null and not is_agency() then
    raise exception 'only Therapy Marketing Co. can change the service plan';
  end if;
  return new;
end;
$$;

drop trigger if exists business_service_plan_guard on business;
create trigger business_service_plan_guard
  before update on business
  for each row execute function guard_service_plan();

create table marketing_custom_steps (
  id uuid primary key default gen_random_uuid(),
  system_step text not null check (system_step in ('found', 'chosen', 'referred', 'booked', 'watch')),
  title text not null check (char_length(title) between 1 and 200),
  why text check (why is null or char_length(why) <= 500),
  how_to text[] not null default '{}' check (cardinality(how_to) <= 8),
  link_href text check (link_href is null or (char_length(link_href) <= 500 and (link_href like '/admin/%' or link_href like 'https://%'))),
  link_text text check (link_text is null or char_length(link_text) <= 60),
  owner text not null default 'agency' check (owner in ('practice', 'agency')),
  counselor_page_id uuid references pages(id) on delete cascade,
  minutes integer check (minutes is null or minutes between 1 and 2400),
  impact integer not null default 3 check (impact between 1 and 5),
  due_date date,
  status text not null default 'active' check (status in ('proposed', 'active', 'archived')),
  source text not null default 'agency' check (source in ('agency', 'assistant')),
  reason text check (reason is null or char_length(reason) <= 500),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index marketing_custom_steps_status_idx on marketing_custom_steps (status);

alter table marketing_custom_steps enable row level security;

-- The agency: everything (files, approves, dismisses, edits).
create policy "agency can read custom steps" on marketing_custom_steps
  for select using (is_agency());
create policy "agency can add custom steps" on marketing_custom_steps
  for insert with check (is_agency());
create policy "agency can update custom steps" on marketing_custom_steps
  for update using (is_agency()) with check (is_agency());
create policy "agency can delete custom steps" on marketing_custom_steps
  for delete using (is_agency());

-- The owner: reads steps once they're approved (never proposals).
create policy "owner can read active custom steps" on marketing_custom_steps
  for select using (is_owner() and status <> 'proposed');

-- A counselor: reads approved steps meant for them.
create policy "counselor can read own custom steps" on marketing_custom_steps
  for select using (
    status = 'active'
    and linked_counselor_page_id() is not null
    and counselor_page_id = linked_counselor_page_id()
  );

grant select, insert, update, delete on marketing_custom_steps to authenticated;

-- ------------------------------------------------------ assistant writes
create or replace function agent_submit_step(
  p_system_step text,
  p_title text,
  p_why text,
  p_how_to text[],
  p_owner text,
  p_minutes integer,
  p_due_date date,
  p_reason text,
  p_link_href text default null,
  p_link_text text default null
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
  if coalesce(trim(p_title), '') = '' then
    raise exception 'title is required';
  end if;
  if coalesce(trim(p_reason), '') = '' or length(p_reason) > 500 then
    raise exception 'reason must be 1 to 500 characters';
  end if;
  if (select count(*) from marketing_custom_steps where source = 'assistant' and status = 'proposed') >= 10 then
    raise exception 'too many proposed steps (10); wait for review';
  end if;
  if exists (
    select 1 from marketing_custom_steps
    where status in ('proposed', 'active') and lower(trim(title)) = lower(trim(p_title))
  ) then
    raise exception 'a step with this title is already proposed or active';
  end if;

  insert into marketing_custom_steps (system_step, title, why, how_to, link_href, link_text, owner, minutes, due_date, status, source, reason, created_by)
  values (p_system_step, trim(p_title), p_why, coalesce(p_how_to, '{}'), p_link_href, p_link_text, coalesce(p_owner, 'agency'), p_minutes, p_due_date, 'proposed', 'assistant', p_reason, auth.uid())
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function agent_submit_step(text, text, text, text[], text, integer, date, text, text, text) from public, anon;
grant execute on function agent_submit_step(text, text, text, text[], text, integer, date, text, text, text) to authenticated;

-- ------------------------------------------------------- assistant reads
create or replace function agent_marketing_steps()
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
  return jsonb_build_object(
    'service_plan', (select service_plan from business limit 1),
    'filed_steps', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'title', s.title,
        'system_step', s.system_step,
        'owner', s.owner,
        'due_date', s.due_date,
        'status', s.status,
        'reason', s.reason,
        'created_at', s.created_at,
        'reviewed_at', s.reviewed_at,
        'step_status', st.status,
        'done_at', st.done_at
      ) order by s.created_at desc)
      from marketing_custom_steps s
      left join marketing_step_status st on st.step_key = 'custom:' || s.id
      where s.source = 'assistant'
    ), '[]'::jsonb),
    'step_status', coalesce((
      select jsonb_agg(jsonb_build_object(
        'step_key', step_key,
        'status', status,
        'snoozed_until', snoozed_until,
        'done_at', done_at
      ) order by step_key)
      from marketing_step_status
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function agent_marketing_steps() from public, anon;
grant execute on function agent_marketing_steps() to authenticated;
