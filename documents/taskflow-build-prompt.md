# TaskFlow Hackathon Application — Master Build Prompt

You are building a production-quality hackathon MVP called **TaskFlow**.

TaskFlow is a collaborative task management system where individuals and teams can create projects, invite registered users by username, assign tasks, track progress, submit work summaries, review completed work, reassign tasks, and view a GitHub-style activity history.

Build the application in exactly four phases. Do not skip a phase. At the end of every phase, explain what was created, how to verify it, and what remains before continuing.

## Required technology

- React with TypeScript
- Vite
- React Router
- Tailwind CSS
- shadcn/ui or an equivalent accessible component system
- Supabase Authentication
- Supabase PostgreSQL
- Supabase Row Level Security (RLS)
- Supabase Realtime where useful
- Vercel for deployment
- React Hook Form and Zod for forms and validation

Do not use Next.js. Do not create a separate Express or Node backend for the MVP. Supabase is the backend service. Use Supabase Edge Functions only when server-only logic is genuinely required.

## Product requirements

### Authentication and profiles

Implement:

- Email/password signup and login
- Optional Google and GitHub OAuth configuration
- Logout and persistent sessions
- Protected application routes
- Unique lowercase usernames similar to GitHub
- Display name, avatar, bio, and account creation date

### Projects

Users can create projects with:

- Name
- Description
- Project type: `individual` or `team`
- Optional deadline

The creator becomes the project owner.

Individual projects are personal projects and cannot add members. Team projects allow invitations to already registered users by username.

### Project roles

Implement these project roles:

- `owner`: manages the project, members, tasks, reviews, and reassignment
- `member`: views the project and works on tasks assigned to them

Members must not be able to approve their own work, manage project membership, close tasks, or reassign tasks.

### Tasks

Tasks must support:

- Title
- Description
- Assignee
- Priority
- Due date
- Status
- Labels
- Creation and update timestamps

Use these statuses:

```text
todo
in_progress
submitted
needs_changes
completed
closed
```

The normal workflow is:

```text
todo → in_progress → submitted → completed → closed
```

An owner can send a submitted task to `needs_changes`, or reassign it to another project member.

When a member submits work, require a short work summary similar to a Git commit message.

### Activity history

Record a GitHub-style timeline for every important task event:

- Task created
- Task assigned
- Task reassigned
- Status changed
- Work submitted
- Changes requested
- Task approved
- Task completed
- Task closed

Every activity record must include the actor, action type, optional message, old status, new status, and timestamp.

### Badges

Create a simple badge system with at least:

- First Project
- First Completed Task
- Ten Completed Tasks

Badge awarding must be based on trusted database/server logic, not only frontend code.

## Phase 1 — Supabase and database setup

Create a complete Phase 1 guide and SQL migration.

The SQL must create these tables:

- `profiles`
- `projects`
- `project_members`
- `project_invitations`
- `tasks`
- `task_activity`
- `badges`
- `user_badges`
- `notifications`

The schema must include:

- UUID primary keys where appropriate
- Foreign keys
- Useful indexes
- `created_at` and `updated_at` timestamps
- Check constraints for project types, roles, invitation states, priorities, and task statuses
- Case-insensitive uniqueness for usernames
- Safe delete behavior that preserves historical task activity

Create a profile automatically when a Supabase Auth user signs up. Use a database trigger or an explicitly documented safe alternative.

Write RLS policies for every table. Policies must enforce:

- Users can read and update their own profile, subject to username rules.
- Users can see only projects they own or belong to.
- Only project owners can update project settings.
- Only team-project owners can invite or remove members.
- Members can read tasks belonging to their projects.
- Members can update only tasks assigned to themselves.
- Only project owners can approve, close, or reassign tasks.
- Users can create activity entries only through safe allowed actions.
- Users cannot fabricate ownership or admin permissions from the browser.

Also provide:

- Seed data instructions for two test users and sample projects/tasks
- A list of Supabase Auth settings to enable
- Required environment variables
- A two-account RLS verification checklist

Do not expose a Supabase service-role key in frontend code.

## Phase 2 — Folder and file creation

Create the Vite React TypeScript project and implement a clean structure similar to:

```text
src/
├── components/
│   ├── layout/
│   ├── projects/
│   ├── tasks/
│   ├── members/
│   └── ui/
├── hooks/
├── lib/
│   ├── supabase.ts
│   ├── validations.ts
│   └── permissions.ts
├── pages/
│   ├── Landing.tsx
│   ├── Login.tsx
│   ├── Signup.tsx
│   ├── UsernameSetup.tsx
│   ├── Dashboard.tsx
│   ├── ProjectDetails.tsx
│   ├── Profile.tsx
│   └── NotFound.tsx
├── routes/
├── types/
├── App.tsx
└── main.tsx
```

Create:

- Supabase client initialization
- Auth provider/context
- Protected route component
- React Router routes
- Database TypeScript types
- Reusable loading, empty, error, and confirmation components
- Toast notification system
- Responsive application shell with sidebar/top navigation

Use these environment variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

## Phase 3 — Application implementation and complete testing

Build the application in this order:

1. Landing page
2. Signup, login, logout, and session restoration
3. Username setup and profile page
4. Dashboard and project list
5. Individual project creation
6. Team project creation
7. Username search and invitations
8. Project member management
9. Task creation and assignment
10. Kanban task board
11. Task detail view
12. Member task updates and work submission
13. Owner review, approval, closure, and reassignment
14. Activity timeline
15. Notifications
16. Badges
17. Mobile responsiveness and visual polish

Test all of the following:

- New user signup
- Login and logout
- Authenticated route protection
- Unique username enforcement
- Individual project creation
- Team project creation
- Invitation acceptance and rejection
- Duplicate membership prevention
- Task assignment
- Member-only task updates
- Work submission with a summary message
- Owner approval
- Owner requesting changes
- Owner reassignment
- Task closing
- Activity timeline accuracy
- Badge awarding
- Realtime updates, if enabled
- Empty, loading, error, and unauthorized states
- Two separate accounts attempting forbidden actions
- Direct URL access to projects the user does not belong to

Before declaring Phase 3 complete, verify permissions against the database and not only the visual interface.

## Phase 4 — Deployment explanation

Provide a beginner-friendly deployment guide that explains:

1. Creating or selecting a Supabase project
2. Running the SQL migration
3. Configuring Supabase Auth providers
4. Setting the Supabase redirect URL
5. Creating a GitHub repository
6. Pushing the Vite project
7. Importing the repository into Vercel
8. Adding Vercel environment variables
9. Configuring SPA routing rewrites for React Router if required
10. Updating Supabase Auth redirect URLs with the public Vercel URL
11. Testing the deployed application with two accounts
12. Checking Supabase logs and Vercel deployment logs
13. Reviewing RLS and removing development-only data

Include a final production checklist covering:

- No service-role key in frontend code
- RLS enabled on every application table
- OAuth redirect URLs configured correctly
- Password/email settings reviewed
- Database indexes present
- Mobile layout tested
- Public URL tested in an incognito window
- Unauthorized data access tested with a second account

## Output rules

At every phase:

- Explain what files or database objects were created.
- Show exact commands or SQL needed.
- State where each command should be executed.
- Explain expected output.
- Provide troubleshooting steps for common errors.
- Do not silently skip security policies or testing.
- Keep the code understandable for a React beginner.

Start with Phase 1 only. Wait for confirmation before moving to Phase 2, then Phase 3, and finally Phase 4.
