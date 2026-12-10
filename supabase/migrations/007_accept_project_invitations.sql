-- Accepting an invitation adds the recipient to the project membership table.

create or replace function public.sync_accepted_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.state = 'accepted' and old.state is distinct from new.state then
    insert into public.project_members (project_id, user_id, role)
    values (new.project_id, new.invitee_id, 'member')
    on conflict (project_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists invitation_accepted_member on public.project_invitations;
create trigger invitation_accepted_member
after update of state on public.project_invitations
for each row execute function public.sync_accepted_invitation();
