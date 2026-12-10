-- TaskFlow Phase 1 schema
-- Run in the Supabase SQL editor. This migration assumes the default auth.users table.

create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.project_type as enum ('individual', 'team');
create type public.project_role as enum ('owner', 'member');
create type public.invitation_state as enum ('pending', 'accepted', 'rejected', 'cancelled');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.task_status as enum ('todo', 'in_progress', 'submitted', 'needs_changes', 'completed', 'closed');

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique check (username::text ~ '^[a-z0-9][a-z0-9_-]{2,31}$'),
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  project_type public.project_type not null,
  deadline date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  role public.project_role not null default 'member',
  joined_at timestamptz not null default timezone('utc', now()),
  primary key (project_id, user_id)
);

create table if not exists public.project_invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete restrict,
  invitee_id uuid not null references public.profiles(id) on delete restrict,
  state public.invitation_state not null default 'pending',
  message text not null default '' check (char_length(message) <= 500),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (project_id, invitee_id, state)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete restrict,
  assignee_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '' check (char_length(description) <= 5000),
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'todo',
  due_date date,
  labels text[] not null default '{}',
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_activity (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  action_type text not null check (action_type in ('created','assigned','reassigned','status_changed','submitted','changes_requested','approved','completed','closed')),
  message text check (message is null or char_length(message) <= 2000),
  old_status public.task_status,
  new_status public.task_status,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete restrict,
  awarded_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, badge_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  project_id uuid references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete restrict,
  kind text not null check (kind in ('invitation','assignment','review','mention','badge')),
  title text not null check (char_length(title) <= 180),
  body text not null default '' check (char_length(body) <= 1000),
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists projects_owner_id_idx on public.projects(owner_id);
create index if not exists project_members_user_id_idx on public.project_members(user_id);
create index if not exists project_invitations_invitee_state_idx on public.project_invitations(invitee_id, state);
create index if not exists tasks_project_status_idx on public.tasks(project_id, status);
create index if not exists tasks_assignee_status_idx on public.tasks(assignee_id, status);
create index if not exists task_activity_task_created_idx on public.task_activity(task_id, created_at desc);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger invitations_updated_at before update on public.project_invitations for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();

create or replace function public.sync_project_owner_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (project_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

drop trigger if exists project_owner_member on public.projects;
create trigger project_owner_member after insert on public.projects for each row execute function public.sync_project_owner_member();

create or replace function public.validate_project_member()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  project_owner uuid;
  current_project_type public.project_type;
begin
  select owner_id, project_type into project_owner, current_project_type from public.projects where id = new.project_id;
  if project_owner is null then raise exception 'Project does not exist'; end if;
  if current_project_type = 'individual' and new.role = 'member' then raise exception 'Individual projects cannot have members'; end if;
  if new.role = 'owner' and (new.user_id <> project_owner) then raise exception 'Only the project owner can have owner role'; end if;
  if new.role = 'member' and new.user_id = project_owner then raise exception 'Project owner must use owner role'; end if;
  return new;
end;
$$;

drop trigger if exists validate_project_member_role on public.project_members;
create trigger validate_project_member_role before insert or update on public.project_members for each row execute function public.validate_project_member();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  suggested text;
begin
  suggested := lower(coalesce(new.raw_user_meta_data ->> 'user_name', split_part(new.email, '@', 1), 'user'));
  suggested := regexp_replace(suggested, '[^a-z0-9_-]', '', 'g');
  suggested := left(case when length(suggested) < 3 then suggested || 'user' else suggested end, 31);
  insert into public.profiles (id, username, display_name)
  values (new.id, suggested, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (username) do nothing;
  return new;
exception when unique_violation then
  insert into public.profiles (id, username, display_name)
  values (new.id, 'user_' || substr(replace(new.id::text, '-', ''), 1, 12), coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.is_project_member(target_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.project_members where project_id = target_project and user_id = auth.uid())
    or exists (select 1 from public.projects where id = target_project and owner_id = auth.uid());
$$;

create or replace function public.is_project_owner(target_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects where id = target_project and owner_id = auth.uid());
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_invitations enable row level security;
alter table public.tasks enable row level security;
alter table public.task_activity enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.notifications enable row level security;

create policy profiles_select_authenticated on public.profiles for select to authenticated using (true);
create policy profiles_insert_self on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy projects_select_members on public.projects for select to authenticated using (owner_id = auth.uid() or public.is_project_member(id));
create policy projects_insert_self on public.projects for insert to authenticated with check (owner_id = auth.uid());
create policy projects_update_owner on public.projects for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy projects_delete_owner on public.projects for delete to authenticated using (owner_id = auth.uid());

create policy project_members_select_members on public.project_members for select to authenticated using (public.is_project_member(project_id));
create policy project_members_insert_owner on public.project_members for insert to authenticated with check (public.is_project_owner(project_id) and role = 'member');
create policy project_members_update_owner on public.project_members for update to authenticated using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id) and role = 'member');
create policy project_members_delete_owner on public.project_members for delete to authenticated using (public.is_project_owner(project_id) and user_id <> auth.uid());

create policy invitations_select_participants on public.project_invitations for select to authenticated using (inviter_id = auth.uid() or invitee_id = auth.uid());
create policy invitations_insert_owner on public.project_invitations for insert to authenticated with check (inviter_id = auth.uid() and public.is_project_owner(project_id));
create policy invitations_update_recipient_or_owner on public.project_invitations for update to authenticated using (invitee_id = auth.uid() or public.is_project_owner(project_id)) with check ((invitee_id = auth.uid() and state in ('accepted','rejected')) or public.is_project_owner(project_id));

create policy tasks_select_members on public.tasks for select to authenticated using (public.is_project_member(project_id));
create policy tasks_insert_owner on public.tasks for insert to authenticated with check (creator_id = auth.uid() and public.is_project_owner(project_id));
create policy tasks_update_assignee_or_owner on public.tasks for update to authenticated using (assignee_id = auth.uid() or public.is_project_owner(project_id)) with check (public.is_project_member(project_id));
create policy tasks_delete_owner on public.tasks for delete to authenticated using (public.is_project_owner(project_id));

create policy activity_select_members on public.task_activity for select to authenticated using (exists (select 1 from public.tasks where tasks.id = task_id and public.is_project_member(tasks.project_id)));
-- Writes should go through RPCs/Edge Functions that validate the transition and actor.
-- Direct activity inserts are intentionally not granted. Use record_task_activity() so
-- the actor and action type are checked against the task's creator, assignee, and owner.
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

create policy badges_select_authenticated on public.badges for select to authenticated using (true);
create policy user_badges_select_authenticated on public.user_badges for select to authenticated using (user_id = auth.uid());
create policy notifications_select_self on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update_self on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into public.badges (slug, name, description) values
  ('first-project', 'First Project', 'Created your first project.'),
  ('first-completed-task', 'First Completed Task', 'Completed your first task.'),
  ('ten-completed-tasks', 'Ten Completed Tasks', 'Completed ten tasks.')
on conflict (slug) do nothing;

-- Safe history retention: tasks use RESTRICT from task_activity, and actors use RESTRICT,
-- so deleting an account cannot silently erase the audit trail. Projects cascade only
-- membership/invitations/notifications, while task activity remains protected.
