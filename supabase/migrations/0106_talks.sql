-- Talk Builder, phase 1: plan and outline (approved by Luke 2026-12-21;
-- Counselor Marking Co./talk-builder/plan.md and
-- talk-builder/copy/01-plan-and-outline.md). A counselor builds a
-- community talk from what the host asked for to a timed outline and a
-- handout. Talks are not client records: the Plan carries a fixed reminder
-- not to include anything about a client.
--
-- Who sees what (plan "Who sees what"): every counselor (staff linked to a
-- counselor page), owners and the agency can create talks. A talk is
-- edited only by the person who made it. Owners and the agency can see
-- every talk in the practice and copy one as their own. The growth agents'
-- assistant login sees nothing (no policy matches it).

create table talks (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references admin_users(id) on delete set null default auth.uid(),
  partner_id uuid references referral_partners(id) on delete set null,
  version_of uuid references talks(id) on delete set null,
  title text not null default '' check (char_length(title) <= 200),
  status text not null default 'idea' check (status in ('idea', 'asked', 'booked', 'given')),
  talk_date date,
  place text check (place is null or char_length(place) <= 300),
  length_minutes integer not null default 30 check (length_minutes between 5 and 240),
  audience text not null default 'public'
    check (audience in ('parents', 'teachers', 'church', 'employees', 'students', 'professionals', 'public', 'other')),
  audience_other text check (audience_other is null or char_length(audience_other) <= 120),
  host_request text check (host_request is null or char_length(host_request) <= 10000),
  -- The five questions: { believe, remember, monday, pushback, include }.
  answers jsonb not null default '{}'::jsonb,
  objectives_on boolean not null default false,
  objectives jsonb not null default '[]'::jsonb,
  -- src/lib/talkBuilder.ts TALK_STRUCTURES key, null until picked.
  structure text,
  -- [{ id, kind, title, minutes, points, one_line, sources, takeaway }]
  sections jsonb not null default '[]'::jsonb,
  presenter_name text check (presenter_name is null or char_length(presenter_name) <= 200),
  presenter_credentials text check (presenter_credentials is null or char_length(presenter_credentials) <= 200),
  -- The handout once edited (null: built from the talk).
  handout jsonb,
  attendance integer check (attendance is null or attendance between 0 and 100000),
  after_notes text check (after_notes is null or char_length(after_notes) <= 5000),
  -- When "Gave a talk" was put on the host's timeline (logged once).
  given_logged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pg_column_size(sections) < 500000)
);
create index talks_owner_idx on talks (owner_user_id);
create index talks_partner_idx on talks (partner_id) where partner_id is not null;
create trigger talks_set_updated_at before update on talks
  for each row execute function set_updated_at();

alter table talks enable row level security;

create policy "admin reads every talk" on talks
  for select using (is_owner() or is_agency());
create policy "people read own talks" on talks
  for select using (owner_user_id = auth.uid() and (is_owner() or is_agency() or linked_counselor_page_id() is not null));
create policy "people add own talks" on talks
  for insert with check (owner_user_id = auth.uid() and (is_owner() or is_agency() or linked_counselor_page_id() is not null));
create policy "people edit own talks" on talks
  for update using (owner_user_id = auth.uid() and (is_owner() or is_agency() or linked_counselor_page_id() is not null))
  with check (owner_user_id = auth.uid());
create policy "people delete own talks" on talks
  for delete using (owner_user_id = auth.uid() and (is_owner() or is_agency() or linked_counselor_page_id() is not null));
grant select, insert, update, delete on talks to authenticated;

-- A counselor can only point a talk at a partner they can see (their own;
-- owners see all), so a talk can't be tied to someone else's partner.
create or replace function enforce_talk_partner() returns trigger
language plpgsql as $$
begin
  if new.partner_id is not null and (tg_op = 'INSERT' or new.partner_id is distinct from old.partner_id)
     and not exists (select 1 from referral_partners where id = new.partner_id) then
    raise exception 'Pick a host from your referral partners.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger talks_partner_guard before insert or update on talks
  for each row execute function enforce_talk_partner();

-- "Gave a talk" on the host's timeline. It counts as contact with the
-- partner (only notes and stage changes don't).
alter table referral_partner_activities
  drop constraint if exists referral_partner_activities_activity_type_check;
alter table referral_partner_activities
  add constraint referral_partner_activities_activity_type_check check (activity_type in (
    'email', 'call', 'visit', 'meeting', 'materials', 'thank_you', 'note', 'reply', 'stage', 'talk'
  ));

-- Writing help (talk-assist) has a daily limit per practice. One row per
-- day with a count; nothing about what was asked. Only the function (the
-- service role) reads or writes it.
create table talk_assist_usage (
  day date primary key,
  requests integer not null default 0
);
alter table talk_assist_usage enable row level security;

-- Counts one request and says whether it's within the limit.
create or replace function take_talk_assist(p_cap integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into talk_assist_usage (day, requests) values ((now() at time zone 'America/New_York')::date, 1)
  on conflict (day) do update set requests = talk_assist_usage.requests + 1
  returning requests into n;
  return n <= p_cap;
end $$;
revoke all on function take_talk_assist(integer) from public, anon, authenticated;
grant execute on function take_talk_assist(integer) to service_role;
