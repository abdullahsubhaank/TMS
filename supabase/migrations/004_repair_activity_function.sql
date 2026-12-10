-- Repair for projects where the original schema was applied before the
-- guarded activity function was added.

create or replace function public.record_task_activity(
  target_task uuid,
  target_action text,
  target_message text default null,
  target_old_status public.task_status default null,
  target_new_status public.task_status default null
)
returns public.task_activity language plpgsql security definer set search_path = public as $$
declare
  current_task public.tasks;
  inserted public.task_activity;
  actor_is_owner boolean;
begin
  select * into current_task from public.tasks where id = target_task;
  if current_task.id is null or not public.is_project_member(current_task.project_id) then raise exception 'Task is not accessible'; end if;
  actor_is_owner := public.is_project_owner(current_task.project_id);
  if target_action in ('approved','completed','closed','changes_requested','reassigned','assigned') and not actor_is_owner then raise exception 'Only owners can perform this activity'; end if;
  if target_action = 'submitted' and current_task.assignee_id <> auth.uid() then raise exception 'Only the assignee can submit work'; end if;
  if target_action = 'created' and current_task.creator_id <> auth.uid() then raise exception 'Only the creator can record creation'; end if;
  if target_action not in ('created','assigned','reassigned','status_changed','submitted','changes_requested','approved','completed','closed') then raise exception 'Invalid activity type'; end if;
  insert into public.task_activity (task_id, actor_id, action_type, message, old_status, new_status)
  values (target_task, auth.uid(), target_action, target_message, target_old_status, target_new_status)
  returning * into inserted;
  return inserted;
end;
$$;

revoke all on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) from public;
grant execute on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) to authenticated;
