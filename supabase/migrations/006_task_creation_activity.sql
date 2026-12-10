-- Record task creation in the same audit trail used by workflow transitions.
-- Run after 001_taskflow_schema.sql and 002_task_workflow_rpc.sql.

create or replace function public.record_task_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.task_activity (task_id, actor_id, action_type, message)
  values (new.id, new.creator_id, 'created', 'Task created.')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists task_created_activity on public.tasks;
create trigger task_created_activity
after insert on public.tasks
for each row execute function public.record_task_created();
