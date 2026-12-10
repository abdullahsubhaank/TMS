-- Server-side guards for collaboration actions. UI restrictions are not enough.

create or replace function public.validate_task_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.assignee_id is not null and not exists (
    select 1 from public.project_members
    where project_id = new.project_id and user_id = new.assignee_id
  ) then
    raise exception 'Assignee must be a member of the project';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_task_assignment on public.tasks;
create trigger validate_task_assignment
before insert on public.tasks
for each row execute function public.validate_task_assignment();

create or replace function public.validate_team_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.projects where id = new.project_id and project_type = 'team') then
    raise exception 'Only team projects can invite members';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_team_invitation on public.project_invitations;
create trigger validate_team_invitation
before insert on public.project_invitations
for each row execute function public.validate_team_invitation();
