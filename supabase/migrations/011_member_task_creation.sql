-- Allow any accepted project member to create a task.
-- Assignment is still limited to users who are already members by the
-- validate_task_assignment trigger.

drop policy if exists tasks_insert_owner on public.tasks;
drop policy if exists tasks_insert_members on public.tasks;
create policy tasks_insert_members
on public.tasks for insert to authenticated
with check (creator_id = auth.uid() and public.is_project_member(project_id));
