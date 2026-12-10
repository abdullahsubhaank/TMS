import { z } from 'zod'

export const authSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
})

export const signupSchema = authSchema.extend({
  displayName: z.string().trim().min(2, 'Add your name so teammates know who you are.'),
})

export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{2,31}$/, 'Use 3–32 letters, numbers, hyphens, or underscores.')

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Give your project a name.').max(100),
  description: z.string().trim().max(2000),
  type: z.enum(['individual', 'team']),
  deadline: z.string().optional(),
})

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Give the task a title.').max(180),
  description: z.string().trim().max(5000),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().optional(),
})

export const workSummarySchema = z.string().trim().min(12, 'Add a short summary of what changed.').max(2000)
