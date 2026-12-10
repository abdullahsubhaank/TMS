# TaskFlow Phase 1 — Supabase setup

The migrations in `supabase/migrations/001_taskflow_schema.sql` through `013_repair_task_workflow_permissions.sql` create the TaskFlow data model, indexes, timestamps, signup profile trigger, seed badges, RLS policies, workflow guards, PostgREST role grants, signup repairs, task creation audit logging, membership creation when invitations are accepted, server-side collaboration guards, repaired invitation state, secure project creation, Realtime publication setup, member task creation, compatibility with the legacy `task_activity.project_id` column, and documented workflow permissions. If the tables already exist, apply `004_repair_activity_function.sql`, `005_repair_profile_trigger.sql`, `006_task_creation_activity.sql`, `007_accept_project_invitations.sql`, `008_collaboration_guards.sql`, `009_permissions_and_project_rpc.sql`, `010_enable_realtime.sql`, `011_member_task_creation.sql`, `012_repair_task_activity_project.sql`, and `013_repair_task_workflow_permissions.sql` as needed.

## Setup order

1. Create a Supabase project.
2. In **Authentication → Providers**, enable Email. Google and GitHub are optional; if enabled, add their provider credentials and the deployed callback URL.
3. Run the migration in the Supabase SQL editor (or with the Supabase CLI).
4. Add the frontend variables to `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The frontend must never receive `SUPABASE_SERVICE_ROLE_KEY`.

## Auth settings

- Email confirmations: enable for production; disable only for local smoke tests.
- Minimum password length: 8 or more.
- Set Site URL and Redirect URLs for local Vite (`http://localhost:5173`) and the Vercel deployment.
- Configure Google/GitHub OAuth only when the provider callback URLs are ready.

## Seed/demo data

The migration seeds the three required badges. To create two test users, use **Authentication → Users → Add user** or sign up through the application. The signup trigger creates each profile automatically. After both users exist, run a small authenticated seed script using the Supabase client or SQL editor with known UUIDs:

```sql
-- Replace both UUIDs with auth.users IDs from the dashboard.
insert into public.projects (owner_id, name, description, project_type)
values ('OWNER_UUID', 'Demo team project', 'RLS verification project', 'team')
returning id;

insert into public.project_members (project_id, user_id, role)
values ('PROJECT_UUID', 'MEMBER_UUID', 'member');

insert into public.tasks (project_id, creator_id, assignee_id, title, description)
values ('PROJECT_UUID', 'OWNER_UUID', 'MEMBER_UUID', 'Verify member workflow', 'A task used for two-account testing.');
```

## Two-account RLS checklist

Run each check while signed in as the named account, using the browser client (never the service role):

| Check | Owner | Member |
| --- | --- | --- |
| Read the project and its tasks | Yes | Yes |
| Update project settings | Yes | No |
| Invite or remove members | Yes | No |
| Update a task assigned to self | Yes | Yes |
| Update a task assigned to another user | Yes | No |
| Approve / close a submitted task | Yes | No |
| Reassign a task | Yes | No |
| Read task activity | Yes | Yes |
| Read another user’s notifications | No | No |

The frontend may hide unavailable actions, but the RLS policies and workflow trigger/RPCs are the source of truth. Call `transition_task(task_id, next_status, work_summary)` for review workflow and `reassign_task(task_id, assignee_id)` for owner reassignment so the status change and activity record stay together.

## Phase 1 handoff

Created: schema, relationships, constraints, indexes, profile-on-signup trigger, safe historical activity references, badge seed data, and table-level RLS policies.

Remaining: apply the workflow and API-grants migrations, connect realtime subscriptions, and run the two-account checklist against a real project.
