export type ProjectType = 'individual' | 'team'
export type TaskStatus = 'todo' | 'in_progress' | 'submitted' | 'needs_changes' | 'completed' | 'closed'
export type Priority = 'low' | 'medium' | 'high'

export interface Project {
  id: string
  name: string
  description: string
  type: ProjectType
  progress: number
  taskCount: number
  memberCount: number
  deadline?: string
  color: string
  initials: string
}

export interface ProjectMember {
  userId: string
  name: string
  username: string
  initials: string
  role: 'owner' | 'member'
}

export interface Task {
  id: string
  title: string
  description: string
  projectId: string
  projectName?: string
  assigneeId?: string
  assignee: string
  assigneeInitials: string
  status: TaskStatus
  priority: Priority
  due: string
  labels: string[]
}

export interface Activity {
  id: string
  actor: string
  actorInitials: string
  action: string
  detail: string
  time: string
  color: string
}
