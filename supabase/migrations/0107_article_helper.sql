-- Article helper (half-done steps, piece 4; wording approved by Luke
-- 2026-12-22, Counselor Marking Co./half-done-steps/copy/04-article-helper.md).
-- A counselor's answers to the helper's questions, saved on the article's
-- content plan item so they're still there when they come back:
-- { kind: 'answer' | 'teach', answer: {opening, q1..q5}, teach: {opening, q1..q5} }.
alter table content_plan_items
  add column writing_answers jsonb not null default '{}'::jsonb
  check (jsonb_typeof(writing_answers) = 'object' and pg_column_size(writing_answers) < 100000);

-- Counselors (staff) could change only status, notes and linked_page_id on
-- their own assigned items (0062). They can now save their answers too.
create or replace function enforce_content_plan_staff_update()
returns trigger as $$
begin
  if not is_owner() and not is_agency() then
    if to_jsonb(new) - 'status' - 'notes' - 'linked_page_id' - 'writing_answers' - 'updated_at'
       is distinct from to_jsonb(old) - 'status' - 'notes' - 'linked_page_id' - 'writing_answers' - 'updated_at'
    then
      raise exception 'you can only update status, notes, your writing answers, and linked_page_id on your own assigned content plan items';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;
