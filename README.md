# TaskFlow

TaskFlow is a calm, collaborative task management MVP built from the provided hackathon prompt.

## Run locally

```bash
npm install
npm run dev
```

The UI requires Supabase authentication by default. Copy `.env.example` to `.env.local` and add the Supabase URL and publishable key. For local-only visual review, set `VITE_DEMO_MODE=true`; this flag is ignored in production builds.

For Vercel, add these environment variables for the **Production**, **Preview**, and **Development** environments, then redeploy:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
VITE_DEMO_MODE=false
```

## Current phase status

- Phase 1: Supabase schema, trigger, indexes, RLS policies, badge seeds, API grants, signup repairs, task audit logging, invitation acceptance, collaboration guards, authenticated permissions, secure project creation, Realtime publication setup, member task creation, legacy activity-schema repair, and workflow permission repair are in `supabase/migrations/001_taskflow_schema.sql` through `013_repair_task_workflow_permissions.sql` and `documents/phase-1-supabase-guide.md`.
- Phase 2: Vite + React + TypeScript structure, client initialization, responsive shell, routes, and reusable UI styles are implemented.
- Phase 3: Landing, auth UI, dashboard, project creation, projects, task board, project detail, activity, profile settings, invitations, member acceptance, task assignment, and demo interactions are implemented.
- Phase 4 in progress: Supabase auth/session wiring, protected routes, signup metadata, profile loading/saving, username validation, logout, server-validated task transition/reassignment functions, project/task loading, collaboration flows, project creation, and realtime refresh subscriptions are connected. Notifications, badge awarding, and two-account end-to-end verification remain.

## Verify

```bash
npm run build
```

The current build passes with TypeScript checking and a Vite production bundle.
