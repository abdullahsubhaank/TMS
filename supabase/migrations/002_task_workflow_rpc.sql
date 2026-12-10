-- TaskFlow workflow guards.
-- Apply after 001_taskflow_schema.sql. These functions make status changes and
-- reassignment auditable and server-validated.

create or replace function public.validate_task_transition()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner_id uuid;
  owner_actor boolean;
begin
  select projects.owner_id into owner_id from public.projects where projects.id = new.project_id;
  owner_actor := owner_id = auth.uid();
  if old.project_id <> new.project_id then raise exception 'A task cannot move projects'; end if;
  if old.assignee_id is distinct from new.assignee_id and not owner_actor then raise exception 'Only the project owner can reassign tasks'; end if;
  if old.assignee_id is distinct from new.assignee_id and new.assignee_id is not null and not exists (select 1 from public.project_members where project_id = new.project_id and user_id = new.assignee_id) then raise exception 'Assignee must be a project member'; end if;
  if old.status is distinct from new.status then
    if old.status = 'todo' and new.status = 'in_progress' then null;
    elsif old.status = 'in_progress' and new.status = 'submitted' and old.assignee_id = auth.uid() then null;
    elsif old.status = 'submitted' and new.status in ('needs_changes', 'completed') and owner_actor then null;
    elsif old.status = 'needs_changes' and new.status = 'in_progress' and old.assignee_id = auth.uid() then null;
    elsif old.status = 'completed' and new.status = 'closed' and owner_actor then null;
    elsif owner_actor and new.status = 'in_progress' then null;
    else raise exception 'Invalid task transition from % to %', old.status, new.status;
    end if;
  end if;
  if old.status in ('completed', 'closed') and (new.title <> old.title or new.description <> old.description or new.priority <> old.priority or new.due_date is distinct from old.due_date or new.labels <> old.labels) then raise exception 'Completed and closed tasks are read-only'; end if;
  return new;
end;
$$;

drop trigger if exists validate_task_transition on public.tasks;
create trigger validate_task_transition before update on public.tasks for each row execute function public.validate_task_transition();

create or replace function public.transition_task(target_task uuid, next_status public.task_status, work_summary text default null)
returns public.tasks language plpgsql security definer set search_path = public as $$
declare
  current_task public.tasks;
  updated_task public.tasks;
  project_owner uuid;
  actor_is_owner boolean;
  activity_type text := 'status_changed';
begin
  select * into current_task from public.tasks where id = target_task for update;
  if current_task.id is null then raise exception 'Task not found'; end if;
  if not public.is_project_member(current_task.project_id) then raise exception 'Task is not accessible'; end if;
  select owner_id into project_owner from public.projects where id = current_task.project_id;
  actor_is_owner := project_owner = auth.uid();
  if next_status = 'submitted' then
    if current_task.assignee_id <> auth.uid() then raise exception 'Only the assignee can submit work'; end if;
    if coalesce(char_length(trim(work_summary)), 0) < 12 then raise exception 'A work summary of at least 12 characters is required'; end if;
    activity_type := 'submitted';
  elsif next_status = 'needs_changes' then
    if not actor_is_owner then raise exception 'Only the project owner can request changes'; end if;
    if coalesce(char_length(trim(work_summary)), 0) < 12 then raise exception 'Explain what needs to change'; end if;
    activity_type := 'changes_requested';
  elsif next_status = 'completed' then
    if not actor_is_owner or current_task.status <> 'submitted' then raise exception 'Only an owner can approve submitted work'; end if;
    activity_type := 'approved';
  elsif next_status = 'closed' then
    if not actor_is_owner or current_task.status <> 'completed' then raise exception 'Only an owner can close completed work'; end if;
    activity_type := 'closed';
  elsif next_status = 'in_progress' and current_task.status not in ('todo', 'needs_changes') then
    raise exception 'This task cannot be started from its current status';
  end if;
  update public.tasks set status = next_status, completed_at = case when next_status = 'completed' then timezone('utc', now()) when next_status in ('todo','in_progress','submitted','needs_changes') then null else completed_at end where id = target_task returning * into updated_task;
  perform public.record_task_activity(target_task, activity_type, work_summary, current_task.status, next_status);
  return updated_task;
end;
$$;

create or replace function public.reassign_task(target_task uuid, next_assignee uuid)
returns public.tasks language plpgsql security definer set search_path = public as $$
declare
  current_task public.tasks;
  updated_task public.tasks;
begin
  select * into current_task from public.tasks where id = target_task for update;
  if current_task.id is null or not public.is_project_owner(current_task.project_id) then raise exception 'Only the project owner can reassign tasks'; end if;
  if not exists (select 1 from public.project_members where project_id = current_task.project_id and user_id = next_assignee) then raise exception 'Assignee must be a project member'; end if;
  update public.tasks set assignee_id = next_assignee, status = case when status in ('completed','closed') then 'todo' else 'in_progress' end where id = target_task returning * into updated_task;
  perform public.record_task_activity(target_task, 'reassigned', 'Task reassigned to a new teammate.', current_task.status, updated_task.status);
  return updated_task;
end;
$$;

revoke all on function public.transition_task(uuid, public.task_status, text) from public;
revoke all on function public.reassign_task(uuid, uuid) from public;
grant execute on function public.transition_task(uuid, public.task_status, text) to authenticated;
grant execute on function public.reassign_task(uuid, uuid) to authenticated;
