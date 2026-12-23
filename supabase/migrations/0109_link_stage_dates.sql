-- Links and listings: the day each stage was reached (Luke, 12/23/2026), so
-- the link screen shows "Started 12/20/2026" and "Submitted 12/22/2026"
-- under its stage line, and Today's "In progress" card can say how long
-- something has been waiting. live_on (0077) already covers Live.
alter table link_opportunities
  add column if not exists started_on date,
  add column if not exists submitted_on date;
