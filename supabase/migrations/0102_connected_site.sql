-- "Connect your existing site" (2026-12-10; plan: Counselor Marking Co./
-- connect-existing-site/plan.md). A practice that keeps its own website
-- (Wix, Squarespace, WordPress, ...) uses the platform without our public
-- site. This deployment then builds only the dashboard ("portal"), the
-- hosted inquiry form (/inquiry/) and the embed script (/embed.js), which the
-- practice adds to its own site.
--
-- site_mode
--   'built'     (default): we built and host the public website (every
--               client before this migration). Nothing changes for them.
--   'connected': the practice's own site at connected_site_url. Public
--               pages aren't built; website-only admin screens are hidden.
-- connected_site_builder: which builder, for the right how-to steps.
-- connected_site_check: the latest "Check it" result, written by the
--   publish-site function (action check-connected-site) with the service
--   role. Shape: { checked_at, url, form, link, analytics, schema,
--   other_forms, pages: [{ url, status, ... }], error }.
--
-- Counselors on a connected site are still 'Counselor Profile' rows in
-- `pages` (caseload, routing and the form's counselor choice read them);
-- they're data only and are never built as pages.

alter table business
  add column if not exists site_mode text not null default 'built',
  add column if not exists connected_site_url text,
  add column if not exists connected_site_builder text,
  add column if not exists connected_site_check jsonb;

alter table business drop constraint if exists business_site_mode_check;
alter table business add constraint business_site_mode_check check (site_mode in ('built', 'connected'));

alter table business drop constraint if exists business_connected_site_builder_check;
alter table business add constraint business_connected_site_builder_check
  check (connected_site_builder is null or connected_site_builder in ('squarespace', 'wix', 'wordpress', 'other'));

alter table business drop constraint if exists business_connected_site_url_check;
alter table business add constraint business_connected_site_url_check
  check (connected_site_url is null or connected_site_url ~* '^https?://');

-- site_mode, connected_site_url and connected_site_builder are TMC's setup
-- choices; the check result is written only by the function. The existing
-- business update policies (owner / agency) still apply to the rest of the
-- row, so guard these columns: only an agency login may change them.
create or replace function business_guard_connected_site() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.site_mode is distinct from old.site_mode
      or new.connected_site_url is distinct from old.connected_site_url
      or new.connected_site_builder is distinct from old.connected_site_builder
      or new.connected_site_check is distinct from old.connected_site_check)
     and coalesce(auth.role(), '') = 'authenticated'
     and not exists (select 1 from admin_users where id = auth.uid() and role = 'agency' and status = 'active') then
    raise exception 'Only Therapy Marketing Co. can change how this website is connected';
  end if;
  return new;
end;
$$;

drop trigger if exists business_guard_connected_site on business;
create trigger business_guard_connected_site before update on business
  for each row execute function business_guard_connected_site();
