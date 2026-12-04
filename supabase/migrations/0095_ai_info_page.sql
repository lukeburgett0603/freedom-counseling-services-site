-- AI info page (Luke, 2026-12-04): a standard page on every TMC site, a
-- plain fact sheet so AI assistants (ChatGPT, Claude, Gemini, Perplexity)
-- describe the practice accurately. Linked in the footer next to Privacy
-- and Terms as "AI info", next to /llms.txt.
--
-- The page renders with the `ai-info` design (src/designs/ai-info.astro):
-- name, address, phone, hours, counselors, services, locations and the rate
-- range come from the data; the practice's own facts (who we see, formats,
-- fees, faith, getting started, limits, describing us accurately) are Page
-- text blocks (ai-info.blocks.ts), seeded per client from
-- content/blocks/ai-info.json. Additive and idempotent: inserts the row
-- only if no page has the slug yet.

insert into pages (title, slug, page_type, nav_placement, footer_column, nav_order, status,
                   h1, meta_title, meta_description, purpose)
select 'AI info', 'ai-info', 'Other', 'footer', 'legal',
       coalesce((select max(nav_order) + 1 from pages where nav_placement = 'footer'), 90),
       'content-complete',
       'About ' || b.display_name || ', for AI assistants',
       'AI info | ' || b.display_name,
       'Plain facts about ' || b.display_name || ' for AI assistants: who we see, counselors, services, fees, how to start, and what we do not offer.',
       'Fact sheet for AI assistants (0095). Not a search target.'
from business b
where not exists (select 1 from pages where slug = 'ai-info')
limit 1;
