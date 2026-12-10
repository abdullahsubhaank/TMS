-- Accepting an invitation adds the recipient to project_members.
-- This migration is defensive because some early databases used a
-- project_invitations table without the state column.

do $$
begin
  if to_regtype('public.invitation_state') is null then
    create type public.invitation_state as enum ('pending', 'accepted', 'rejected', 'cancelled');
  end if;
end;
$$;

alter table if exists public.project_invitations
  add column if not exists state public.invitation_state;

-- Copy a legacy status column when present, without referencing it at parse
-- time on databases where it does not exist.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'project_invitations'
      and column_name = 'status'
  ) then
    execute $sql$
      update public.project_invitations
      set state = case lower(status::text)
        when 'accepted' then 'accepted'::public.invitation_state
        when 'rejected' then 'rejected'::public.invitation_state
        when 'cancelled' then 'cancelled'::public.invitation_state
        else 'pending'::public.invitation_state
      end
      where state is null
    $sql$;
  end if;
end;
$$;

update public.project_invitations
set state = 'pending'
where state is null;

alter table public.project_invitations
  alter column state set default 'pending',
  alter column state set not null;

create index if not exists project_invitations_invitee_state_idx
  on public.project_invitations(invitee_id, state);

create or replace function public.sync_accepted_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_state text;
  previous_state text;
begin
  current_state := coalesce(to_jsonb(new)->>'state', to_jsonb(new)->>'status');
  previous_state := coalesce(to_jsonb(old)->>'state', to_jsonb(old)->>'status');

  if current_state = 'accepted' and previous_state is distinct from current_state then
    insert into public.project_members (project_id, user_id, role)
    values (new.project_id, new.invitee_id, 'member')
    on conflict (project_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists invitation_accepted_member on public.project_invitations;
create trigger invitation_accepted_member
after update on public.project_invitations
for each row execute function public.sync_accepted_invitation();
