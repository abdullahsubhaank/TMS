-- Repair authenticated API access and create projects through auth.uid().
-- Run after 007_accept_project_invitations.sql and 008_collaboration_guards.sql.

grant usage on schema public to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_members to authenticated;
grant select, insert, update on public.project_invitations to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select on public.task_activity to authenticated;
grant select on public.badges to authenticated;
grant select on public.user_badges to authenticated;
grant select, update on public.notifications to authenticated;

grant execute on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) to authenticated;
grant execute on function public.transition_task(uuid, public.task_status, text) to authenticated;
grant execute on function public.reassign_task(uuid, uuid) to authenticated;

-- Recreate the policies used by the client. DROP/CREATE makes this safe to
-- apply when a previous attempt left an incomplete policy set behind.
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_invitations enable row level security;
alter table public.tasks enable row level security;
alter table public.task_activity enable row level security;

drop policy if exists profiles_select_authenticated on public.profiles;
create policy profiles_select_authenticated
on public.profiles for select to authenticated
using (true);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self
on public.profiles for insert to authenticated
with check (id = auth.uid());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists projects_select_members on public.projects;
create policy projects_select_members
on public.projects for select to authenticated
using (owner_id = auth.uid() or public.is_project_member(id));

drop policy if exists projects_insert_self on public.projects;
create policy projects_insert_self
on public.projects for insert to authenticated
with check (owner_id = auth.uid());

drop policy if exists projects_update_owner on public.projects;
create policy projects_update_owner
on public.projects for update to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists projects_delete_owner on public.projects;
create policy projects_delete_owner
on public.projects for delete to authenticated
using (owner_id = auth.uid());

drop policy if exists project_members_select_members on public.project_members;
create policy project_members_select_members
on public.project_members for select to authenticated
using (public.is_project_member(project_id));

drop policy if exists project_members_insert_owner on public.project_members;
create policy project_members_insert_owner
on public.project_members for insert to authenticated
with check (public.is_project_owner(project_id) and role = 'member');

drop policy if exists project_members_update_owner on public.project_members;
create policy project_members_update_owner
on public.project_members for update to authenticated
using (public.is_project_owner(project_id))
with check (public.is_project_owner(project_id) and role = 'member');

drop policy if exists project_members_delete_owner on public.project_members;
create policy project_members_delete_owner
on public.project_members for delete to authenticated
using (public.is_project_owner(project_id) and user_id <> auth.uid());

drop policy if exists invitations_select_participants on public.project_invitations;
create policy invitations_select_participants
on public.project_invitations for select to authenticated
using (inviter_id = auth.uid() or invitee_id = auth.uid());

drop policy if exists invitations_insert_owner on public.project_invitations;
create policy invitations_insert_owner
on public.project_invitations for insert to authenticated
with check (inviter_id = auth.uid() and public.is_project_owner(project_id));

drop policy if exists invitations_update_recipient_or_owner on public.project_invitations;
create policy invitations_update_recipient_or_owner
on public.project_invitations for update to authenticated
using (invitee_id = auth.uid() or public.is_project_owner(project_id))
with check (
  (invitee_id = auth.uid() and state in ('accepted', 'rejected'))
  or public.is_project_owner(project_id)
);

drop policy if exists tasks_select_members on public.tasks;
create policy tasks_select_members
on public.tasks for select to authenticated
using (public.is_project_member(project_id));

drop policy if exists tasks_insert_owner on public.tasks;
drop policy if exists tasks_insert_members on public.tasks;
create policy tasks_insert_members
on public.tasks for insert to authenticated
with check (creator_id = auth.uid() and public.is_project_member(project_id));

drop policy if exists tasks_update_assignee_or_owner on public.tasks;
create policy tasks_update_assignee_or_owner
on public.tasks for update to authenticated
using (assignee_id = auth.uid() or public.is_project_owner(project_id))
with check (public.is_project_member(project_id));

drop policy if exists tasks_delete_owner on public.tasks;
create policy tasks_delete_owner
on public.tasks for delete to authenticated
using (public.is_project_owner(project_id));

drop policy if exists activity_select_members on public.task_activity;
create policy activity_select_members
on public.task_activity for select to authenticated
using (
  exists (
    select 1
    from public.tasks
    where tasks.id = task_activity.task_id
      and public.is_project_member(tasks.project_id)
  )
);

-- The browser never supplies owner_id. The function derives it from the
-- signed-in JWT, so a client cannot create a project for another user.
create or replace function public.create_project(
  target_name text,
  target_description text default '',
  target_type public.project_type default 'team',
  target_deadline date default null
)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  created_project public.projects;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create a project';
  end if;

  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Complete your profile before creating a project';
  end if;

  insert into public.projects (owner_id, name, description, project_type, deadline)
  values (
    auth.uid(),
    trim(target_name),
    coalesce(target_description, ''),
    target_type,
    target_deadline
  )
  returning * into created_project;

  return created_project;
end;
$$;

revoke all on function public.create_project(text, text, public.project_type, date) from public;
grant execute on function public.create_project(text, text, public.project_type, date) to authenticated;
