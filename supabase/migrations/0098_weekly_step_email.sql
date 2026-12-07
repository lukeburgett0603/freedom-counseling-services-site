-- "Your next marketing step", phase 4 (2026-12-06; plan:
-- Counselor Marking Co./next-marketing-step/plan.md): the Monday email
-- (send-partner-digest, 0086) now opens with "Your step this week", the
-- practice's top step from the shared library, so a practice gets one email,
-- not two. On by default for anyone who already gets the weekly email; this
-- switch leaves the step out and keeps only the partner news.

alter table business
  add column if not exists digest_include_step boolean not null default true;
