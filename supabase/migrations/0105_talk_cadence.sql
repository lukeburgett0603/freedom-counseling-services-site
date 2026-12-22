-- Talk kit (half-done steps, piece 3, approved by Luke 2026-12-21;
-- Counselor Marking Co./half-done-steps/copy/03-talk-kit.md): the practice
-- chooses how often it wants to give a community talk. The "Plan your next
-- talk" step comes back on that schedule (marketingSteps.ts, next-talk).
-- Set in the talk kit on Referral partners; owners can already update
-- business (same as availability_update_cadence, 0087).
alter table business
  add column if not exists talk_cadence_months integer not null default 3
    check (talk_cadence_months in (3, 6, 12));
