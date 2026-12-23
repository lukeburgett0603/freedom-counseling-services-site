-- Google posts: which of the month's ready posts went up (Luke,
-- 12/23/2026). The Google profile page's post library (src/lib/postLibrary.ts)
-- shows "Posted 12/21/2026 by Luke" on a post once someone marks it, so a
-- practice never has to check Google to remember what it posted. Marking
-- one also marks the monthly "Post an update" marketing step done.
-- Nothing is posted from the platform; this only records it.
create table if not exists google_post_log (
  id uuid primary key default gen_random_uuid(),
  post_year integer not null check (post_year between 2020 and 2100),
  post_month integer not null check (post_month between 0 and 11), -- 0 = January
  post_key text not null check (char_length(post_key) <= 200),
  posted_at timestamptz not null default now(),
  posted_by uuid default auth.uid() references auth.users(id) on delete set null,
  posted_by_name text check (posted_by_name is null or char_length(posted_by_name) <= 120),
  unique (post_year, post_month, post_key)
);

alter table google_post_log enable row level security;

create policy "admin can read google posts" on google_post_log
  for select using (is_owner() or is_agency());
create policy "admin can add google posts" on google_post_log
  for insert with check (is_owner() or is_agency());
create policy "admin can delete google posts" on google_post_log
  for delete using (is_owner() or is_agency());
