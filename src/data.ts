import type { Activity, Project, Task } from './types'

export const projects: Project[] = [
  {
    id: 'atlas',
    name: 'Campus Atlas',
    description: 'A shared map of student spaces, events, and everyday campus life.',
    type: 'team',
    progress: 72,
    taskCount: 18,
    memberCount: 6,
    deadline: 'Jun 28, 2025',
    color: 'coral',
    initials: 'CA',
  },
  {
    id: 'launchpad',
    name: 'Launchpad',
    description: 'A lightweight launch plan for the next TaskFlow release.',
    type: 'team',
    progress: 44,
    taskCount: 12,
    memberCount: 4,
    deadline: 'Jul 12, 2025',
    color: 'blue',
    initials: 'LP',
  },
  {
    id: 'personal',
    name: 'Personal systems',
    description: 'Small improvements that make focused work feel easier.',
    type: 'individual',
    progress: 88,
    taskCount: 9,
    memberCount: 1,
    color: 'violet',
    initials: 'PS',
  },
]

export const tasks: Task[] = [
  { id: 't1', title: 'Polish the mobile navigation', description: 'Make the project shell feel native on small screens.', projectId: 'atlas', assignee: 'You', assigneeInitials: 'AK', status: 'in_progress', priority: 'high', due: 'Today', labels: ['Design', 'Mobile'] },
  { id: 't2', title: 'Write the onboarding walkthrough', description: 'Help first-time members understand the project flow.', projectId: 'atlas', assignee: 'Maya Chen', assigneeInitials: 'MC', status: 'submitted', priority: 'medium', due: 'Tomorrow', labels: ['Content'] },
  { id: 't3', title: 'Connect invite acceptance flow', description: 'Finish the happy path from email invite to team access.', projectId: 'atlas', assignee: 'You', assigneeInitials: 'AK', status: 'todo', priority: 'high', due: 'Jun 18', labels: ['Engineering'] },
  { id: 't4', title: 'Define release checklist', description: 'Turn the launch notes into a reusable checklist.', projectId: 'launchpad', assignee: 'Arjun Rao', assigneeInitials: 'AR', status: 'completed', priority: 'low', due: 'Jun 10', labels: ['Planning'] },
  { id: 't5', title: 'Update empty states', description: 'Add clear guidance for projects without tasks yet.', projectId: 'launchpad', assignee: 'You', assigneeInitials: 'AK', status: 'in_progress', priority: 'medium', due: 'Jun 21', labels: ['Design'] },
  { id: 't6', title: 'Clean up weekly review', description: 'Consolidate recurring review notes into one flow.', projectId: 'personal', assignee: 'You', assigneeInitials: 'AK', status: 'completed', priority: 'low', due: 'Jun 08', labels: ['Systems'] },
]

export const activity: Activity[] = [
  { id: 'a1', actor: 'Maya Chen', actorInitials: 'MC', action: 'submitted a task', detail: 'Write the onboarding walkthrough', time: '18 min ago', color: 'mint' },
  { id: 'a2', actor: 'You', actorInitials: 'AK', action: 'moved a task to', detail: 'In progress · Polish the mobile navigation', time: '42 min ago', color: 'orange' },
  { id: 'a3', actor: 'Arjun Rao', actorInitials: 'AR', action: 'completed a task', detail: 'Define release checklist', time: '2 hr ago', color: 'blue' },
  { id: 'a4', actor: 'Maya Chen', actorInitials: 'MC', action: 'joined the project', detail: 'Campus Atlas', time: 'Yesterday', color: 'violet' },
]
