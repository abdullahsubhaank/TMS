-- Repair task creation/activity logging for databases whose task_activity table
-- also requires project_id. The current schema can omit it because it derives
-- the project through tasks, so both shapes are supported dynamically.

create or replace function public.record_task_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'task_activity'
      and column_name = 'project_id'
  ) then
    execute $sql$
      insert into public.task_activity (task_id, project_id, actor_id, action_type, message)
      values ($1, $2, $3, 'created', 'Task created.')
      on conflict do nothing
    $sql$
    using new.id, new.project_id, new.creator_id;
  else
    insert into public.task_activity (task_id, actor_id, action_type, message)
    values (new.id, new.creator_id, 'created', 'Task created.')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists task_created_activity on public.tasks;
create trigger task_created_activity
after insert on public.tasks
for each row execute function public.record_task_created();

create or replace function public.record_task_activity(
  target_task uuid,
  target_action text,
  target_message text default null,
  target_old_status public.task_status default null,
  target_new_status public.task_status default null
)
returns public.task_activity
language plpgsql
security definer
set search_path = public
as $$
declare
  current_task public.tasks;
  inserted public.task_activity;
  actor_is_owner boolean;
  has_project_id boolean;
  has_old_status boolean;
  has_new_status boolean;
begin
  select * into current_task from public.tasks where id = target_task;
  if current_task.id is null or not public.is_project_member(current_task.project_id) then
    raise exception 'Task is not accessible';
  end if;

  actor_is_owner := public.is_project_owner(current_task.project_id);
  if target_action in ('approved','completed','closed','changes_requested','reassigned','assigned') and not actor_is_owner then
    raise exception 'Only owners can perform this activity';
  end if;
  if target_action = 'submitted' and current_task.assignee_id <> auth.uid() then
    raise exception 'Only the assignee can submit work';
  end if;
  if target_action = 'created' and current_task.creator_id <> auth.uid() then
    raise exception 'Only the creator can record creation';
  end if;
  if target_action not in ('created','assigned','reassigned','status_changed','submitted','changes_requested','approved','completed','closed') then
    raise exception 'Invalid activity type';
  end if;

  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'task_activity'
      and column_name = 'project_id'
  ) into has_project_id;
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'task_activity'
      and column_name = 'old_status'
  ) into has_old_status;
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'task_activity'
      and column_name = 'new_status'
  ) into has_new_status;

  if has_project_id and has_old_status and has_new_status then
    execute $sql$
      insert into public.task_activity (task_id, project_id, actor_id, action_type, message, old_status, new_status)
      values ($1, $2, $3, $4, $5, $6, $7)
      returning *
    $sql$
    into inserted
    using target_task, current_task.project_id, auth.uid(), target_action, target_message, target_old_status, target_new_status;
  elsif has_project_id then
    execute $sql$
      insert into public.task_activity (task_id, project_id, actor_id, action_type, message)
      values ($1, $2, $3, $4, $5)
      returning *
    $sql$
    into inserted
    using target_task, current_task.project_id, auth.uid(), target_action, target_message;
  elsif has_old_status and has_new_status then
    execute $sql$
      insert into public.task_activity (task_id, actor_id, action_type, message, old_status, new_status)
      values ($1, $2, $3, $4, $5, $6)
      returning *
    $sql$
    into inserted
    using target_task, auth.uid(), target_action, target_message, target_old_status, target_new_status;
  else
    execute $sql$
      insert into public.task_activity (task_id, actor_id, action_type, message)
      values ($1, $2, $3, $4)
      returning *
    $sql$
    into inserted
    using target_task, auth.uid(), target_action, target_message;
  end if;

  return inserted;
end;
$$;

revoke all on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) from public;
grant execute on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) to authenticated;
