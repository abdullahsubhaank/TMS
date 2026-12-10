-- TaskFlow API grants.
-- RLS policies decide which rows a user can access; these grants allow the
-- authenticated PostgREST role to reach the tables in the first place.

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

revoke all on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) from public;
grant execute on function public.record_task_activity(uuid, text, text, public.task_status, public.task_status) to authenticated;

grant execute on function public.transition_task(uuid, public.task_status, text) to authenticated;
grant execute on function public.reassign_task(uuid, uuid) to authenticated;
