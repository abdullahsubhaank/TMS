-- Repair profile creation for users whose generated username collides.
-- This keeps Auth signup successful while guaranteeing every user gets a profile.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
  candidate_username text;
begin
  base_username := lower(coalesce(new.raw_user_meta_data ->> 'user_name', split_part(coalesce(new.email, 'user'), '@', 1), 'user'));
  base_username := regexp_replace(base_username, '[^a-z0-9_-]', '', 'g');
  base_username := left(case when length(base_username) < 3 then base_username || 'user' else base_username end, 22);
  candidate_username := base_username;

  if exists (select 1 from public.profiles where username = candidate_username) then
    candidate_username := left(base_username, 22) || '_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, candidate_username, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
