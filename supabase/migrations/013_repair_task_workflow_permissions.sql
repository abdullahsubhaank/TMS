-- Enforce the documented TaskFlow workflow in the server-side transition RPC.
-- Members may update only tasks assigned to themselves. Owners review and close.

-- Repair projects created before the owner-membership trigger was installed.
insert into public.project_members (project_id, user_id, role)
select id, owner_id, 'owner'::public.project_role
from public.projects
on conflict (project_id, user_id) do update
set role = 'owner'::public.project_role;

create or replace function public.transition_task(
  target_task uuid,
  next_status public.task_status,
  work_summary text default null
)
returns public.tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  current_task public.tasks;
  updated_task public.tasks;
  project_owner uuid;
  actor_is_owner boolean;
  actor_is_assignee boolean;
  activity_type text := 'status_changed';
begin
  select * into current_task
  from public.tasks
  where id = target_task
  for update;

  if current_task.id is null then
    raise exception 'Task not found';
  end if;
  if not public.is_project_member(current_task.project_id) then
    raise exception 'Task is not accessible';
  end if;

  select owner_id into project_owner
  from public.projects
  where id = current_task.project_id;

  actor_is_owner := project_owner = auth.uid();
  actor_is_assignee := current_task.assignee_id = auth.uid();

  if not actor_is_owner and not actor_is_assignee then
    raise exception 'Only the assigned member or project owner can update this task';
  end if;

  if next_status = 'submitted' then
    if not actor_is_assignee then
      raise exception 'Only the assignee can submit work';
    end if;
    if coalesce(char_length(trim(work_summary)), 0) < 12 then
      raise exception 'A work summary of at least 12 characters is required';
    end if;
    activity_type := 'submitted';
  elsif next_status = 'needs_changes' then
    if not actor_is_owner then
      raise exception 'Only the project owner can request changes';
    end if;
    if coalesce(char_length(trim(work_summary)), 0) < 12 then
      raise exception 'Explain what needs to change';
    end if;
    if current_task.status <> 'submitted' then
      raise exception 'Only submitted work can be sent back for changes';
    end if;
    activity_type := 'changes_requested';
  elsif next_status = 'completed' then
    if not actor_is_owner or current_task.status <> 'submitted' then
      raise exception 'Only the owner can approve submitted work';
    end if;
    activity_type := 'approved';
  elsif next_status = 'closed' then
    if not actor_is_owner or current_task.status <> 'completed' then
      raise exception 'Only the owner can close completed work';
    end if;
    activity_type := 'closed';
  elsif next_status = 'in_progress' then
    if current_task.status not in ('todo', 'needs_changes') then
      raise exception 'This task cannot be started from its current status';
    end if;
  elsif next_status = 'todo' then
    raise exception 'Tasks cannot return to Todo through the workflow';
  end if;

  update public.tasks
  set status = next_status,
      completed_at = case
        when next_status = 'completed' then timezone('utc', now())
        when next_status in ('todo', 'in_progress', 'submitted', 'needs_changes') then null
        else completed_at
      end
  where id = target_task
  returning * into updated_task;

  perform public.record_task_activity(
    target_task,
    activity_type,
    work_summary,
    current_task.status,
    next_status
  );

  return updated_task;
end;
$$;

revoke all on function public.transition_task(uuid, public.task_status, text) from public;
grant execute on function public.transition_task(uuid, public.task_status, text) to authenticated;
