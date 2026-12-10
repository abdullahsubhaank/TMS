import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Bell, BookOpen, Boxes, CalendarDays, Check, ChevronDown, CircleHelp, ClipboardList,
  Clock3, FolderKanban, Gauge, GitBranch, LayoutDashboard, ListTodo, Menu, MoreHorizontal, Plus,
  RefreshCw, Search, Settings, Sparkles, Target, Users, X, Zap,
} from 'lucide-react'
import { activity as seedActivity, projects as seedProjects, tasks as seedTasks } from './data'
import type { Activity, Project, ProjectMember, Task, TaskStatus } from './types'
import { useAuth } from './lib/auth'
import { authSchema, signupSchema, taskSchema, usernameSchema } from './lib/validations'
import { supabase } from './lib/supabase'
import { ProtectedRoute } from './routes/ProtectedRoute'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, path: '/app' },
  { label: 'My tasks', icon: ListTodo, path: '/app/tasks' },
  { label: 'Projects', icon: FolderKanban, path: '/app/projects' },
  { label: 'Activity', icon: GitBranch, path: '/app/activity' },
]

function App() {
  return <Routes><Route path="/" element={<Landing />} /><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/signup" element={<AuthPage mode="signup" />} /><Route path="/app/*" element={<ProtectedRoute><AppShell /></ProtectedRoute>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
}

function Landing() {
  return (
    <div className="landing-page">
      <header className="marketing-header page-width">
        <Link className="brand" to="/"><span className="brand-mark">TF</span><span>taskflow</span></Link>
        <nav className="marketing-nav"><a href="#how-it-works">How it works</a><a href="#principles">Principles</a><Link to="/login">Sign in</Link></nav>
        <Link className="button button-dark button-small" to="/signup">Start for free <ArrowRight size={15} /></Link>
      </header>
      <main>
        <section className="hero page-width">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> Calm work, clearly moving</div>
            <h1>Make progress<br /><span>visible.</span></h1>
            <p className="hero-text">TaskFlow gives teams a simple place to decide what matters, do the work, and leave a trail worth following.</p>
            <div className="hero-actions"><Link className="button button-primary" to="/signup">Create your workspace <ArrowRight size={17} /></Link><Link className="text-link" to="/app">Explore the demo <span>↗</span></Link></div>
            <div className="hero-proof"><div className="avatar-stack"><span className="avatar avatar-orange">AK</span><span className="avatar avatar-blue">MC</span><span className="avatar avatar-purple">AR</span><span className="avatar avatar-mint">+6</span></div><span>Built for teams that care about the work.</span></div>
          </div>
          <div className="hero-visual">
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <div className="floating-note note-one">today’s focus <strong>ship the small thing</strong></div>
            <div className="workspace-preview">
              <div className="preview-top"><div className="mini-brand"><span className="brand-mark">TF</span> taskflow</div><div className="preview-status"><span className="status-live" /> synced just now</div></div>
              <div className="preview-body"><div className="preview-sidebar"><div className="preview-side-title">WORKSPACE</div><div className="preview-side-item selected"><LayoutDashboard size={13} /> Overview</div><div className="preview-side-item"><FolderKanban size={13} /> Projects</div><div className="preview-side-item"><ListTodo size={13} /> My tasks</div><div className="preview-side-item"><GitBranch size={13} /> Activity</div></div><div className="preview-main"><div className="preview-kicker">MONDAY · JUNE 16</div><h3>Good work<br /><span>is a team sport.</span></h3><div className="preview-cards"><div className="preview-card card-orange"><span>IN PROGRESS</span><strong>Polish mobile navigation</strong><div className="mini-progress"><i /></div></div><div className="preview-card card-blue"><span>UP NEXT</span><strong>Connect invite flow</strong><div className="mini-dots"><i /><i /><i /><i /></div></div></div><div className="preview-timeline"><div className="timeline-line" /><div className="timeline-event"><span className="event-dot orange-dot" /><span><b>You</b> moved a task to In progress</span><small>42m</small></div><div className="timeline-event"><span className="event-dot mint-dot" /><span><b>Maya</b> submitted work for review</span><small>1h</small></div></div></div></div>
            </div>
            <div className="floating-note note-two"><Sparkles size={14} /> first project <strong>unlocked</strong></div>
          </div>
        </section>
        <section className="principles page-width" id="principles"><div className="section-intro"><div className="eyebrow">A quieter way to collaborate</div><h2>Everything your team needs.<br /><em>Nothing in the way.</em></h2></div><div className="principle-grid"><Feature icon={<Target size={22} />} title="One clear next step" text="Tasks stay focused with owners, priorities, and due dates that mean something." /><Feature icon={<GitBranch size={22} />} title="A trail of good work" text="Every handoff and decision leaves a useful, human-readable history." /><Feature icon={<Users size={22} />} title="Built for the whole team" text="Invite people by username, share context, and keep moving together." /></div></section>
        <section className="quote-band" id="how-it-works"><div className="page-width quote-inner"><span className="quote-mark">“</span><p>The best project management tool is the one that helps you get back to the work.</p><span className="quote-credit">TaskFlow principle 01</span></div></section>
      </main>
      <footer className="marketing-footer page-width"><Link className="brand" to="/"><span className="brand-mark">TF</span><span>taskflow</span></Link><span>Make progress visible.</span></footer>
    </div>
  )
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <article className="feature-card"><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p></article>
}

function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate()
  const { signIn, signUp, resendConfirmation, signInWithGoogle, isConfigured, isDemoMode } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignup = mode === 'signup'
  const handleSubmit = async () => {
    setError('')
    setNotice('')
    const result = isSignup ? signupSchema.safeParse({ email, password, displayName: name }) : authSchema.safeParse({ email, password })
    if (!result.success) { setError(result.error.issues[0]?.message ?? 'Check the form and try again.'); return }
    setSubmitting(true)
    const response: { error?: string; needsConfirmation?: boolean } = isSignup ? await signUp(email, password, name) : await signIn(email, password)
    setSubmitting(false)
    if (response.error) { setError(response.error); return }
    if (response.needsConfirmation) { setConfirmationEmail(email); setNotice('Account created. Check your email to confirm it, then come back to sign in.'); return }
    navigate('/app')
  }
  const handleGoogle = async () => {
    setError('')
    if (isDemoMode) { navigate('/app'); return }
    const response = await signInWithGoogle()
    if (response.error) setError(response.error)
  }
  const handleResend = async () => {
    setError('')
    const response = await resendConfirmation(confirmationEmail)
    if (response.error) setError(response.error)
    else setNotice('A new confirmation email has been sent.')
  }
  return <div className="auth-page"><div className="auth-art"><Link className="brand brand-light" to="/"><span className="brand-mark">TF</span><span>taskflow</span></Link><div className="auth-art-copy"><div className="eyebrow eyebrow-light">Make progress visible</div><h1>Less status<br /><span>theatre.</span><br />More momentum.</h1><p>A home for the work that matters and the people making it happen.</p></div><div className="auth-art-foot">“Clarity is a kindness to your future self.”</div></div><div className="auth-form-wrap"><div className="auth-form"><div className="mobile-brand"><Link className="brand" to="/"><span className="brand-mark">TF</span><span>taskflow</span></Link></div><div className="eyebrow">Welcome to TaskFlow</div><h2>{isSignup ? 'Create your workspace.' : 'Welcome back.'}</h2><p className="form-intro">{isSignup ? 'Start with a focused place for your next project.' : 'Sign in to pick up where you left off.'}</p>{!isConfigured && !isDemoMode && <div className="form-message error-message">Secure authentication is not configured for this deployment. Add the Supabase environment variables in Vercel before using TaskFlow.</div>}{isSignup && <label>Name<input value={name} onChange={e => setName(e.target.value)} placeholder="Alex Kim" /></label>}<label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>{error && <div className="form-message error-message">{error}</div>}{notice && <div className="form-message success-message">{notice}</div>}{confirmationEmail && <button className="resend-link" onClick={handleResend}>Resend confirmation email</button>}<button className="button button-primary full-width" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Connecting…' : isSignup ? 'Create workspace' : 'Sign in'} <ArrowRight size={17} /></button><div className="auth-divider"><span>or continue with</span></div><button className="social-button" onClick={handleGoogle}>Continue with Google</button><p className="auth-switch">{isSignup ? 'Already have an account?' : 'New to TaskFlow?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link></p><p className="demo-note"><Zap size={14} /> {isDemoMode ? 'Local demo mode is enabled.' : 'Secure sign-in is required.'}</p></div></div></div>
}

type ProjectRow = { id: string; owner_id: string; name: string; description: string; project_type: 'individual' | 'team'; deadline: string | null }
type TaskRowData = { id: string; title: string; description: string; project_id: string; assignee_id: string | null; status: TaskStatus; priority: 'low' | 'medium' | 'high'; due_date: string | null; labels: string[] | null; assignee?: { display_name: string | null; username: string | null } | { display_name: string | null; username: string | null }[] | null }
type ProfileData = { id: string; username: string; display_name: string; avatar_url?: string | null; bio?: string | null }
type CurrentUser = { id: string; name: string; username: string; initials: string }
type TaskDraft = { projectId: string; title: string; description: string; priority: 'low' | 'medium' | 'high'; dueDate?: string; assigneeId: string }
type Invitation = { id: string; projectId: string; projectName: string; inviterName: string }

function projectFromRow(row: ProjectRow, taskRows: TaskRowData[], memberRows: { project_id: string }[]): Project {
  const projectTasks = taskRows.filter(task => task.project_id === row.id)
  const completed = projectTasks.filter(task => task.status === 'completed' || task.status === 'closed').length
  return { id: row.id, name: row.name, description: row.description, type: row.project_type, progress: projectTasks.length ? Math.round((completed / projectTasks.length) * 100) : 0, taskCount: projectTasks.length, memberCount: Math.max(1, memberRows.filter(member => member.project_id === row.id).length), deadline: row.deadline ?? undefined, color: row.project_type === 'team' ? 'blue' : 'violet', initials: row.name.slice(0, 2).toUpperCase() }
}

function taskFromRow(row: TaskRowData, projectNames: Record<string, string>): Task {
  const relation = Array.isArray(row.assignee) ? row.assignee[0] : row.assignee
  const displayName = relation?.display_name || relation?.username || 'Unassigned'
  return { id: row.id, title: row.title, description: row.description, projectId: row.project_id, projectName: projectNames[row.project_id], assigneeId: row.assignee_id ?? undefined, assignee: displayName, assigneeInitials: displayName === 'Unassigned' ? '--' : displayName.slice(0, 2).toUpperCase(), status: row.status, priority: row.priority, due: row.due_date ?? 'No due date', labels: row.labels ?? [] }
}

function AppShell() {
  const { user, isConfigured, isDemoMode } = useAuth()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [profileLoading, setProfileLoading] = useState(isConfigured && !isDemoMode)
  const [projects, setProjects] = useState<Project[]>(() => isDemoMode ? seedProjects : [])
  const [tasks, setTasks] = useState<Task[]>(() => isDemoMode ? seedTasks : [])
  const [activities, setActivities] = useState(() => isDemoMode ? seedActivity : [])
  const [projectMembers, setProjectMembers] = useState<Record<string, ProjectMember[]>>({})
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const [actionError, setActionError] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [taskProjectId, setTaskProjectId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const active = navItems.find(item => item.path === location.pathname)?.label ?? (location.pathname.includes('/project') ? 'Projects' : 'Overview')
  const currentUser: CurrentUser = { id: user?.id ?? '', name: profile?.display_name || user?.user_metadata.full_name || 'Your workspace', username: profile?.username || '', initials: (profile?.display_name || user?.user_metadata.full_name || 'You').slice(0, 2).toUpperCase() }
  const filteredTasks = useMemo(() => tasks.filter(task => task.title.toLowerCase().includes(query.toLowerCase())), [tasks, query])

  const loadSupabaseData = useCallback(async (showLoading = true) => {
    if (!supabase || !isConfigured || !user) return
    if (showLoading) setProfileLoading(true)
    const [{ data: profileRow }, { data: projectRows }, { data: taskRows }, { data: memberRows }, { data: activityRows }, { data: invitationRows }] = await Promise.all([
      supabase.from('profiles').select('id, username, display_name, avatar_url, bio').eq('id', user.id).maybeSingle(),
      supabase.from('projects').select('id, owner_id, name, description, project_type, deadline').order('created_at', { ascending: false }),
      supabase.from('tasks').select('id, title, description, project_id, assignee_id, status, priority, due_date, labels, assignee:profiles!tasks_assignee_id_fkey(display_name, username)').order('updated_at', { ascending: false }),
      supabase.from('project_members').select('project_id, user_id, role, profile:profiles!project_members_user_id_fkey(display_name, username)'),
      supabase.from('task_activity').select('id, action_type, message, created_at, actor:profiles!task_activity_actor_id_fkey(display_name, username)').order('created_at', { ascending: false }).limit(20),
      supabase.from('project_invitations').select('id, project_id, project:projects!project_invitations_project_id_fkey(name), inviter:profiles!project_invitations_inviter_id_fkey(display_name, username)').eq('invitee_id', user.id).eq('state', 'pending'),
    ])
    if (profileRow) setProfile(profileRow as ProfileData)
    else setProfile(null)
    if (projectRows && taskRows) {
      const safeProjects = projectRows as ProjectRow[]
      const safeTasks = taskRows as unknown as TaskRowData[]
      const safeMembers = (memberRows ?? []) as { project_id: string; user_id: string; role: 'owner' | 'member'; profile?: { display_name: string | null; username: string | null } | { display_name: string | null; username: string | null }[] | null }[]
      const projectNames = Object.fromEntries(safeProjects.map(project => [project.id, project.name]))
      setTasks(safeTasks.map(task => taskFromRow(task, projectNames)))
      setProjects(safeProjects.map(project => projectFromRow(project, safeTasks, safeMembers)))
      const groupedMembers: Record<string, ProjectMember[]> = {}
      safeMembers.forEach(member => { const profile = Array.isArray(member.profile) ? member.profile[0] : member.profile; const name = profile?.display_name || profile?.username || 'Team member'; (groupedMembers[member.project_id] ??= []).push({ userId: member.user_id, name, username: profile?.username || '', initials: name.slice(0, 2).toUpperCase(), role: member.role }) })
      safeProjects.forEach(project => {
        if (project.owner_id !== user.id || (groupedMembers[project.id] ?? []).some(member => member.userId === user.id)) return
        const ownerName = profile?.display_name || profile?.username || currentUser.name
        ;(groupedMembers[project.id] ??= []).push({ userId: user.id, name: ownerName, username: profile?.username || '', initials: ownerName.slice(0, 2).toUpperCase(), role: 'owner' })
      })
      setProjectMembers(groupedMembers)
    }
    if (activityRows) setActivities(activityRows.map((item: any) => { const actor = Array.isArray(item.actor) ? item.actor[0] : item.actor; const name = actor?.display_name || actor?.username || 'Someone'; return { id: item.id, actor: name, actorInitials: name.slice(0, 2).toUpperCase(), action: String(item.action_type).replaceAll('_', ' '), detail: item.message || 'Task activity', time: new Date(item.created_at).toLocaleDateString(), color: 'orange' } }))
    if (invitationRows) setInvitations(invitationRows.map((item: any) => { const project = Array.isArray(item.project) ? item.project[0] : item.project; const inviter = Array.isArray(item.inviter) ? item.inviter[0] : item.inviter; return { id: item.id, projectId: item.project_id, projectName: project?.name || 'Project', inviterName: inviter?.display_name || inviter?.username || 'A teammate' } }))
    if (showLoading) setProfileLoading(false)
    setLastSyncedAt(new Date())
  }, [isConfigured, user])

  useEffect(() => {
    if (!supabase || !isConfigured || !user || isDemoMode) return
    const client = supabase
    void loadSupabaseData(true)
    const channel = client.channel('taskflow-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => void loadSupabaseData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => void loadSupabaseData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_members' }, () => void loadSupabaseData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_activity' }, () => void loadSupabaseData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_invitations' }, () => void loadSupabaseData(false))
      .subscribe()
    const fallbackRefresh = window.setInterval(() => void loadSupabaseData(false), 15000)
    return () => { window.clearInterval(fallbackRefresh); void client.removeChannel(channel) }
  }, [isConfigured, isDemoMode, loadSupabaseData, user])

  const refreshWorkspace = async () => {
    setRefreshing(true)
    try { await loadSupabaseData(false) } finally { setRefreshing(false) }
  }

  const changeTaskStatus = async (taskId: string, status: TaskStatus, workSummary?: string) => {
    setActionError('')
    if (supabase && isConfigured && !isDemoMode) {
      const currentTask = tasks.find(task => task.id === taskId)
      const nextStatus = status === 'completed' && currentTask && currentTask.status !== 'submitted'
        ? currentTask.status === 'todo' ? 'in_progress' : 'submitted'
        : status
      const { error } = await supabase.rpc('transition_task', { target_task: taskId, next_status: nextStatus, work_summary: workSummary ?? null })
      if (error) { setActionError(error.message); return { error: error.message } }
      await loadSupabaseData(false)
      return {}
    }
    setTasks(current => current.map(task => task.id === taskId ? { ...task, status } : task))
    return {}
  }

  const createProject = async (project: Project) => {
    if (supabase && isConfigured && user && !isDemoMode) {
      const { error } = await supabase.rpc('create_project', {
        target_name: project.name.trim(),
        target_description: project.description,
        target_type: project.type,
        target_deadline: project.deadline ?? null,
      })
      if (error) return { error: error.message }
      await loadSupabaseData(false)
    } else setProjects(current => [project, ...current])
    setShowCreate(false)
    navigate('/app/projects')
    return {}
  }

  const createTask = async (draft: TaskDraft) => {
    if (supabase && isConfigured && user && !isDemoMode) {
      const { error } = await supabase.from('tasks').insert({ project_id: draft.projectId, creator_id: user.id, assignee_id: draft.assigneeId, title: draft.title, description: draft.description, priority: draft.priority, due_date: draft.dueDate || null, labels: [] })
      if (error) return { error: error.message }
      await loadSupabaseData(false)
    } else { const assignee = (projectMembers[draft.projectId] ?? []).find(member => member.userId === draft.assigneeId) ?? { name: currentUser.name, initials: currentUser.initials }; setTasks(current => [{ id: `local-${Date.now()}`, title: draft.title, description: draft.description, projectId: draft.projectId, assignee: assignee.name, assigneeInitials: assignee.initials, status: 'todo', priority: draft.priority, due: draft.dueDate || 'No due date', labels: [] }, ...current]) }
    setTaskProjectId(null)
    return {}
  }

  const inviteMember = async (projectId: string, username: string) => {
    if (!supabase || !user) return { error: 'Authentication is not available.' }
    const { data: invitee, error: lookupError } = await supabase.from('profiles').select('id').eq('username', username.trim().toLowerCase()).maybeSingle()
    if (lookupError || !invitee) return { error: 'No registered user was found with that username.' }
    const { error } = await supabase.from('project_invitations').insert({ project_id: projectId, inviter_id: user.id, invitee_id: invitee.id, state: 'pending' })
    if (error) return { error: error.code === '23505' ? 'That user already has a pending invitation.' : error.message }
    await loadSupabaseData(false)
    return {}
  }

  const respondToInvitation = async (invitationId: string, state: 'accepted' | 'rejected') => {
    if (!supabase) return
    const { error } = await supabase.from('project_invitations').update({ state }).eq('id', invitationId)
    if (error) throw new Error(error.message)
    await loadSupabaseData(false)
  }

  const handleInvitationAccepted = async (projectId: string) => {
    await loadSupabaseData(false)
    navigate(`/app/projects/${projectId}`)
  }

  if (isConfigured && !isDemoMode && profileLoading) return <div className="route-loading"><span className="loading-orb" /> Loading your workspace…</div>
  if (isConfigured && !isDemoMode && (!profile || !profile.display_name.trim())) return <UsernameSetup user={user} onComplete={setProfile} />

  return <div className="app-shell"><aside className={`app-sidebar ${mobileNavOpen ? 'open' : ''}`}><div className="sidebar-top"><Link className="brand" to="/app"><span className="brand-mark">TF</span><span>taskflow</span></Link><button className="icon-button mobile-close" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X size={19} /></button></div><div className="workspace-switcher"><div className="workspace-avatar">{currentUser.initials.slice(0, 1)}</div><div><strong>{currentUser.name || 'Your workspace'}'s workspace</strong><span>Personal + team</span></div><ChevronDown size={15} /></div><div className="sidebar-label">WORKSPACE</div><nav className="app-nav">{navItems.map(item => <Link key={item.path} className={`app-nav-link ${active === item.label ? 'active' : ''}`} to={item.path} onClick={() => setMobileNavOpen(false)}><item.icon size={18} strokeWidth={active === item.label ? 2.2 : 1.8} /><span>{item.label}</span>{item.label === 'My tasks' && <span className="nav-count">{tasks.filter(task => task.status !== 'completed' && task.status !== 'closed').length}</span>}</Link>)}</nav><div className="sidebar-label sidebar-label-spaced">YOUR PROJECTS <button className="sidebar-plus" onClick={() => setShowCreate(true)} aria-label="Create project"><Plus size={15} /></button></div><div className="project-mini-list">{projects.map(project => <Link key={project.id} to={`/app/projects/${project.id}`} className="project-mini"><span className={`project-dot ${project.color}`} />{project.name}<span className="mini-project-progress">{project.progress}%</span></Link>)}</div><div className="sidebar-bottom"><Link className="app-nav-link" to="/app/settings"><Settings size={18} /><span>Settings</span></Link><div className="user-card"><div className="avatar avatar-orange">{currentUser.initials}</div><div><strong>{currentUser.name}</strong><span>@{currentUser.username || 'profile'}</span></div><MoreHorizontal size={16} /></div></div></aside><div className="app-main"><header className="app-header"><button className="icon-button mobile-menu" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>{active}</strong></div><div className="header-actions"><div className="search-box"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks" /><kbd>⌘ K</kbd></div><button className="button button-quiet button-small sync-button" disabled={refreshing} onClick={() => void refreshWorkspace()} title={lastSyncedAt ? `Last synced ${lastSyncedAt.toLocaleTimeString()}` : 'Refresh workspace'} aria-label="Refresh workspace"><RefreshCw size={15} className={refreshing ? 'refreshing' : ''} />{refreshing ? 'Refreshing…' : 'Refresh'}</button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span /></button><button className="header-avatar">{currentUser.initials}</button></div></header><main className="app-content">{actionError && <div className="form-message error-message global-action-error">{actionError}</div>}<Routes><Route index element={<Dashboard displayName={currentUser.name} projects={projects} tasks={tasks} onCreate={() => setShowCreate(true)} onStatusChange={changeTaskStatus} activities={activities} members={projectMembers} currentUserId={currentUser.id} />} /><Route path="tasks" element={<TasksPage tasks={filteredTasks} members={projectMembers} currentUserId={currentUser.id} onStatusChange={changeTaskStatus} />} /><Route path="projects" element={<ProjectsPage projects={projects} onCreate={() => setShowCreate(true)} />} /><Route path="projects/:projectId" element={<ProjectDetails projects={projects} tasks={tasks} members={projectMembers} onStatusChange={changeTaskStatus} onCreateTask={setTaskProjectId} onInvite={inviteMember} currentUser={currentUser} currentUserId={currentUser.id} />} /><Route path="activity" element={<ActivityPage activities={activities} />} /><Route path="settings" element={<SettingsPage onInvitationAccepted={handleInvitationAccepted} />} /><Route path="*" element={<Navigate to="/app" replace />} /></Routes></main></div>{showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} onCreate={createProject} />}{taskProjectId && <TaskCreateModal projectId={taskProjectId} members={projectMembers[taskProjectId] ?? []} currentUserId={user?.id ?? ''} onClose={() => setTaskProjectId(null)} onCreate={createTask} />}</div>
}

function UsernameSetup({ user, onComplete }: { user: { id: string; user_metadata?: Record<string, unknown> } | null; onComplete: (profile: ProfileData) => void }) {
  const [displayName, setDisplayName] = useState(String(user?.user_metadata?.full_name ?? ''))
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!supabase || !user) return
    const valid = usernameSchema.safeParse(username)
    if (!valid.success) { setError(valid.error.issues[0]?.message ?? 'Choose a valid username.'); return }
    setSaving(true)
    const { data, error: saveError } = await supabase.from('profiles').upsert({ id: user.id, username: valid.data, display_name: displayName.trim(), bio: bio.trim() }, { onConflict: 'id' }).select('id, username, display_name, avatar_url, bio').single()
    setSaving(false)
    if (saveError) { setError(saveError.code === '23505' ? 'That username is already taken.' : saveError.message); return }
    if (data) onComplete(data as ProfileData)
  }
  return <div className="setup-page"><div className="setup-card"><div className="brand"><span className="brand-mark">TF</span><span>taskflow</span></div><div className="eyebrow">One quick first step</div><h1>Make your profile yours.</h1><p>Choose a username your teammates can use to find and invite you.</p><label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Alex Kim" /></label><label>Username<div className="input-prefix"><span>@</span><input value={username} onChange={event => setUsername(event.target.value.toLowerCase())} placeholder="alexkim" /></div></label><label>Bio <span className="label-optional">optional</span><textarea value={bio} onChange={event => setBio(event.target.value)} placeholder="What are you working on?" /></label>{error && <div className="form-message error-message">{error}</div>}<button className="button button-primary full-width" disabled={saving} onClick={save}>{saving ? 'Saving profile…' : 'Continue to workspace'} <ArrowRight size={17} /></button></div></div>
}

function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) { return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div> }

type StatusChange = (taskId: string, status: TaskStatus, workSummary?: string) => void | Promise<unknown>
type TaskAction = { label: string; target: TaskStatus; requiresSummary?: boolean }

function taskActionsFor(task: Task, members: ProjectMember[], currentUserId: string): TaskAction[] {
  const owner = members.some(member => member.userId === currentUserId && member.role === 'owner')
  const assignee = task.assigneeId === currentUserId
  if (task.status === 'todo' && (assignee || owner)) return [{ label: 'Start work', target: 'in_progress' }]
  if (task.status === 'in_progress' && assignee) return [{ label: 'Submit for review', target: 'submitted', requiresSummary: true }]
  if (task.status === 'submitted' && owner) return [{ label: 'Approve', target: 'completed' }, { label: 'Request changes', target: 'needs_changes', requiresSummary: true }]
  if (task.status === 'needs_changes' && assignee) return [{ label: 'Resume work', target: 'in_progress' }]
  if (task.status === 'completed' && owner) return [{ label: 'Close', target: 'closed' }]
  return []
}

function statusLabel(status: TaskStatus) {
  return status === 'in_progress' ? 'In progress' : status === 'needs_changes' ? 'Needs changes' : status.charAt(0).toUpperCase() + status.slice(1)
}

function TaskActionButton({ task, action, onStatusChange }: { task: Task; action: TaskAction; onStatusChange: StatusChange }) {
  const run = () => {
    let summary: string | undefined
    if (action.requiresSummary) {
      summary = window.prompt(action.target === 'submitted' ? 'Add a short work summary (at least 12 characters).' : 'Explain what needs to change (at least 12 characters).') ?? undefined
      if (!summary || summary.trim().length < 12) {
        window.alert('Please enter at least 12 characters so the activity history explains the work.')
        return
      }
    }
    void onStatusChange(task.id, action.target, summary)
  }
  return <button className="button button-quiet button-small workflow-button" onClick={run}>{action.label}</button>
}

function Dashboard({ displayName, projects, tasks, onCreate, onStatusChange, activities, members, currentUserId }: { displayName: string; projects: Project[]; tasks: Task[]; onCreate: () => void; onStatusChange: StatusChange; activities: Activity[]; members: Record<string, ProjectMember[]>; currentUserId: string }) {
  const activeTasks = tasks.filter(task => task.status !== 'completed' && task.status !== 'closed')
  return <><PageHeader eyebrow="Your workspace" title={`Good morning, ${displayName.split(' ')[0] || 'there'}.`} description={projects.length || tasks.length ? 'Here’s the shape of your work today.' : 'Start by creating your first project.'} action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> New project</button>} /><section className="stat-grid"><StatCard icon={<Target size={19} />} tone="orange" label="My open tasks" value={String(activeTasks.length)} detail={activeTasks.length ? 'Keep the momentum going' : 'Nothing assigned yet'} /><StatCard icon={<Check size={19} />} tone="mint" label="Completed tasks" value={String(tasks.filter(task => task.status === 'completed' || task.status === 'closed').length)} detail="Across your workspace" /><StatCard icon={<Clock3 size={19} />} tone="blue" label="Active projects" value={String(projects.length)} detail={projects.length ? 'Workspaces in motion' : 'Create your first one'} /><StatCard icon={<Sparkles size={19} />} tone="violet" label="Team momentum" value={projects.length ? 'Good' : 'Ready'} detail={projects.length ? 'Keep moving together' : 'Invite your teammates'} /></section><section className="dashboard-grid"><div className="content-card task-focus-card"><div className="card-heading"><div><div className="eyebrow">Your focus</div><h2>{activeTasks.length ? 'Keep the good work moving.' : 'Your next step starts here.'}</h2></div><Link className="text-link" to="/app/tasks">View all <ArrowRight size={14} /></Link></div><div className="focus-list">{activeTasks.slice(0, 3).map(task => <TaskRow key={task.id} task={task} onStatusChange={onStatusChange} members={members[task.projectId] ?? []} currentUserId={currentUserId} />)}{activeTasks.length === 0 && <div className="empty-workspace"><Target size={22} /><strong>No open tasks yet.</strong><span>Create a project and add the first task.</span></div>}</div></div><div className="content-card momentum-card"><div className="card-heading"><div><div className="eyebrow">Team momentum</div><h2>{activities.length ? 'Small steps, shared.' : 'A clear start.'}</h2></div><button className="icon-button"><MoreHorizontal size={18} /></button></div><div className="momentum-chart"><div className="chart-grid"><span /><span /><span /><span /></div><svg viewBox="0 0 480 130" preserveAspectRatio="none"><path d="M0 109 C48 102 55 89 100 96 S154 80 198 86 S252 50 298 69 S350 31 392 48 S445 29 480 13" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" /><path d="M0 109 C48 102 55 89 100 96 S154 80 198 86 S252 50 298 69 S350 31 392 48 S445 29 480 13 V130 H0Z" fill="url(#chartFill)" opacity=".17" /><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#fff" /></linearGradient></defs></svg><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Today</span></div></div><div className="momentum-foot"><span><i className="live-dot" /> {activities.length} recorded events</span><strong>{projects.length ? 'On track' : 'Start here'}</strong></div></div></section><section className="lower-grid"><div><div className="section-heading"><div><div className="eyebrow">Projects</div><h2>Where work lives.</h2></div><Link className="text-link" to="/app/projects">See all <ArrowRight size={14} /></Link></div><div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} />)}{projects.length === 0 && <div className="empty-workspace project-empty"><FolderKanban size={22} /><strong>No projects yet.</strong><span>Your first project will appear here.</span></div>}</div></div><ActivityCard items={activities} /></section></>
}

function StatCard({ icon, tone, label, value, detail }: { icon: ReactNode; tone: string; label: string; value: string; detail: string }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></div> }
function TaskRow({ task, onStatusChange, members = [], currentUserId = '' }: { task: Task; onStatusChange: StatusChange; members?: ProjectMember[]; currentUserId?: string }) {
  const actions = taskActionsFor(task, members, currentUserId)
  return <div className="task-row">{actions.length > 0 ? <TaskActionButton task={task} action={actions[0]} onStatusChange={onStatusChange} /> : <span className={`task-status-dot ${task.status}`} aria-label={statusLabel(task.status)} /> }<div className="task-row-copy"><strong>{task.title}</strong><span>{task.projectName ?? (task.projectId === 'atlas' ? 'Campus Atlas' : task.projectId === 'launchpad' ? 'Launchpad' : 'Project')} · <em className={`priority-${task.priority}`}>{task.priority}</em></span></div><span className="task-status-label">{statusLabel(task.status)}</span><span className={`task-due ${task.due === 'Today' ? 'due-today' : ''}`}>{task.due}</span><div className="avatar avatar-small avatar-blue">{task.assigneeInitials}</div>{actions.slice(1).map(action => <TaskActionButton key={action.target} task={task} action={action} onStatusChange={onStatusChange} />)}</div>
}
function ProjectCard({ project }: { project: Project }) { return <Link to={`/app/projects/${project.id}`} className="project-card"><div className={`project-symbol ${project.color}`}>{project.initials}</div><div className="project-card-body"><div className="project-card-top"><h3>{project.name}</h3><span className={`project-type ${project.type}`}>{project.type}</span></div><p>{project.description}</p><div className="project-card-meta"><div className="progress-track"><span style={{ width: `${project.progress}%` }} /></div><span>{project.progress}%</span><span className="meta-divider">·</span><span>{project.taskCount} tasks</span></div></div><ArrowRight size={17} className="project-arrow" /></Link> }
function ActivityCard({ items }: { items: Activity[] }) { return <div className="activity-panel"><div className="section-heading"><div><div className="eyebrow">The trail</div><h2>Recent activity.</h2></div><Link className="text-link" to="/app/activity">Full history <ArrowRight size={14} /></Link></div><div className="activity-list">{items.slice(0, 4).map(item => <div className="activity-item" key={item.id}><div className={`activity-avatar ${item.color}`}>{item.actorInitials}</div><div className="activity-copy"><p><strong>{item.actor}</strong> {item.action}</p><span>{item.detail}</span></div><time>{item.time}</time></div>)}{items.length === 0 && <div className="empty-activity">Activity will appear here as your team works.</div>}</div></div> }
function TasksPage({ tasks, members, currentUserId, onStatusChange }: { tasks: Task[]; members: Record<string, ProjectMember[]>; currentUserId: string; onStatusChange: StatusChange }) {
  const statuses: TaskStatus[] = ['todo', 'in_progress', 'submitted', 'needs_changes', 'completed', 'closed']
  return <><PageHeader eyebrow="Your queue" title="My tasks" description="The work currently asking for your attention." action={<button className="button button-quiet"><CalendarDays size={16} /> This week <ChevronDown size={15} /></button>} /><div className="task-board">{statuses.map(status => <div className="board-column" key={status}><div className="column-heading"><span className={`column-dot ${status}`} /><h2>{statusLabel(status)}</h2><span>{tasks.filter(task => task.status === status).length}</span></div>{tasks.filter(task => task.status === status).map(task => <BoardTask key={task.id} task={task} members={members[task.projectId] ?? []} currentUserId={currentUserId} onStatusChange={onStatusChange} />)}{tasks.filter(task => task.status === status).length === 0 && <div className="empty-column">Nothing here yet.</div>}</div>)}</div></>
}
function BoardTask({ task, members, currentUserId, onStatusChange }: { task: Task; members: ProjectMember[]; currentUserId: string; onStatusChange: StatusChange }) {
  const actions = taskActionsFor(task, members, currentUserId)
  return <article className="board-task"><div className="board-task-top"><span className={`priority-pill ${task.priority}`}>{task.priority}</span><span className="board-status">{statusLabel(task.status)}</span></div><h3>{task.title}</h3><p>{task.description}</p><div className="board-task-bottom"><div className="avatar avatar-small avatar-orange">{task.assigneeInitials}</div><span>{task.due}</span><div className="board-task-actions">{actions.map(action => <TaskActionButton key={action.target} task={task} action={action} onStatusChange={onStatusChange} />)}</div></div></article>
}
function ProjectsPage({ projects, onCreate }: { projects: Project[]; onCreate: () => void }) { return <><PageHeader eyebrow="Your workspace" title="Projects" description="A calm overview of everything you’re building." action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> New project</button>} /><div className="projects-toolbar"><div className="view-toggle"><button className="active"><Boxes size={16} /> Cards</button><button><ListTodo size={16} /> List</button></div><span>{projects.length} active projects</span></div><div className="projects-page-grid">{projects.map(project => <ProjectCard key={project.id} project={project} />)}<button className="new-project-card" onClick={onCreate}><span><Plus size={19} /></span><strong>Start a new project</strong><small>Bring a good idea to life.</small></button></div></> }
function ProjectDetails({ projects, tasks, members, onStatusChange, onCreateTask, onInvite, currentUser, currentUserId }: { projects: Project[]; tasks: Task[]; members: Record<string, ProjectMember[]>; onStatusChange: StatusChange; onCreateTask: (projectId: string) => void; onInvite: (projectId: string, username: string) => Promise<{ error?: string }>; currentUser: CurrentUser; currentUserId: string }) {
  const { pathname } = useLocation()
  const [inviteOpen, setInviteOpen] = useState(false)
  const projectId = pathname.split('/').pop() ?? ''
  const project = projects.find(item => item.id === projectId) ?? projects[0]
  if (!project) return <div className="empty-workspace project-empty"><FolderKanban size={22} /><strong>No project selected.</strong><span>Create a project from the workspace first.</span></div>
  const projectTasks = tasks.filter(task => task.projectId === project.id)
  return <><div className="project-detail-head"><Link className="back-link" to="/app/projects">← Projects</Link><div className={`project-symbol large ${project.color}`}>{project.initials}</div><div className="project-detail-title"><div className="eyebrow">{project.type} project</div><h1>{project.name}</h1><p>{project.description}</p></div>{project.type === 'team' && <button className="button button-quiet" onClick={() => setInviteOpen(true)}><Users size={16} /> Manage team</button>}</div><div className="detail-summary"><div><span>Progress</span><strong>{project.progress}%</strong></div><div><span>Open tasks</span><strong>{projectTasks.filter(task => task.status !== 'completed' && task.status !== 'closed').length}</strong></div><div><span>Members</span><strong>{(members[project.id] ?? []).length || project.memberCount}</strong></div><div><span>Deadline</span><strong>{project.deadline ?? 'No deadline'}</strong></div></div><div className="project-detail-grid"><div className="content-card"><div className="card-heading"><div><div className="eyebrow">Project board</div><h2>What’s moving</h2></div><button className="button button-primary button-small" onClick={() => onCreateTask(project.id)}><Plus size={15} /> Add task</button></div><div className="detail-task-list">{projectTasks.map(task => <TaskRow key={task.id} task={task} onStatusChange={onStatusChange} members={members[task.projectId] ?? []} currentUserId={currentUserId} />)}{projectTasks.length === 0 && <div className="empty-column">No tasks yet. Add the first one.</div>}</div></div><div className="content-card project-members"><div className="card-heading"><div><div className="eyebrow">People</div><h2>Project team</h2></div><button className="icon-button"><MoreHorizontal size={18} /></button></div><div className="member-list">{(members[project.id] ?? []).map(member => <Member key={member.userId} name={member.name} handle={`@${member.username || 'profile'}`} initials={member.initials} role={member.role === 'owner' ? 'Owner' : 'Member'} tone={member.role === 'owner' ? 'orange' : 'blue'} />)}</div>{project.type === 'team' && <button className="invite-button" onClick={() => setInviteOpen(true)}><Plus size={16} /> Invite by username</button>}</div></div><div className="content-card detail-activity"><div className="card-heading"><div><div className="eyebrow">Project history</div><h2>Recent activity</h2></div><Link className="text-link" to="/app/activity">See all <ArrowRight size={14} /></Link></div><ActivityCard items={[]} /></div>{inviteOpen && <InviteModal projectId={project.id} onClose={() => setInviteOpen(false)} onInvite={onInvite} />}</>
}
function Member({ name, handle, initials, role, tone }: { name: string; handle: string; initials: string; role: string; tone: string }) { return <div className="member-row"><div className={`avatar avatar-${tone}`}>{initials}</div><div><strong>{name}</strong><span>{handle}</span></div><em>{role}</em></div> }
function ActivityPage({ activities }: { activities: Activity[] }) { return <><PageHeader eyebrow="A useful trail" title="Activity" description="A chronological record of the work, handoffs, and decisions across your workspace." action={<button className="button button-quiet"><CalendarDays size={16} /> Last 30 days <ChevronDown size={15} /></button>} /><div className="content-card activity-page-card"><div className="activity-filter-row"><div className="filter-chip active">All activity</div><div className="filter-chip">My projects</div><div className="filter-chip">My tasks</div></div><div className="timeline-full">{activities.map(item => <div className="timeline-full-item" key={item.id}><div className={`activity-avatar ${item.color}`}>{item.actorInitials}</div><div className="timeline-full-copy"><p><strong>{item.actor}</strong> {item.action}</p><span>{item.detail}</span></div><time>{item.time}</time></div>)}{activities.length === 0 && <div className="empty-activity">No activity yet. Create a project or task to start the trail.</div>}</div></div></> }
function SettingsPage({ onInvitationAccepted }: { onInvitationAccepted: (projectId: string) => Promise<void> }) {
  const { signOut, isConfigured, user } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(String(user?.user_metadata?.full_name ?? ''))
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [message, setMessage] = useState('')
  const [messageTone, setMessageTone] = useState<'success' | 'error'>('success')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!supabase || !user) return
    supabase.from('profiles').select('display_name, username, bio').eq('id', user.id).single().then(({ data }) => {
      if (!data) return
      setDisplayName(data.display_name || user.user_metadata.full_name || '')
      setUsername(data.username || '')
      setBio(data.bio || '')
    })
  }, [user])

  const saveProfile = async () => {
    setMessage('')
    const validUsername = usernameSchema.safeParse(username)
    if (!validUsername.success) { setMessageTone('error'); setMessage(validUsername.error.issues[0]?.message ?? 'Choose a valid username.'); return }
    setSaving(true)
    if (supabase && user) {
      const { error } = await supabase.from('profiles').update({ display_name: displayName.trim(), username: validUsername.data, bio: bio.trim() }).eq('id', user.id)
      if (error) { setMessageTone('error'); setMessage(error.code === '23505' ? 'That username is already taken.' : error.message); setSaving(false); return }
    }
    setSaving(false)
    setMessageTone('success')
    setMessage('Profile changes saved.')
  }

  return <><PageHeader eyebrow="Your workspace" title="Settings" description="Keep your profile and workspace preferences up to date." /><PendingInvites onAccepted={onInvitationAccepted} /><div className="settings-layout"><div className="settings-nav"><button className="active"><Users size={17} /> Profile</button><button><Settings size={17} /> Workspace</button><button><Bell size={17} /> Notifications</button></div><div className="content-card settings-card"><div className="settings-section"><div className="profile-large"><div className="avatar avatar-orange">{username.slice(0, 2).toUpperCase() || 'YOU'}</div><div><strong>{displayName || 'Your profile'}</strong><span>Profile photo</span></div><button className="button button-quiet button-small">Change</button></div><label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} /></label><label>Username<div className="input-prefix"><span>@</span><input value={username} onChange={event => setUsername(event.target.value.toLowerCase())} /></div></label><label>Bio<textarea value={bio} onChange={event => setBio(event.target.value)} /></label>{message && <div className={`form-message ${messageTone === 'error' ? 'error-message' : 'success-message'}`}>{message}</div>}<div className="settings-actions"><button className="button button-primary" disabled={saving} onClick={saveProfile}>{saving ? 'Saving…' : 'Save changes'}</button><button className="button button-quiet" onClick={async () => { await signOut(); navigate('/') }}>{isConfigured ? 'Sign out' : 'Exit demo'}</button></div></div></div></div></>
}

function PendingInvites({ onAccepted }: { onAccepted: (projectId: string) => Promise<void> }) {
  const { user } = useAuth()
  const [invites, setInvites] = useState<Invitation[]>([])
  const [respondingId, setRespondingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!supabase || !user) return
    supabase.from('project_invitations').select('id, project_id, project:projects!project_invitations_project_id_fkey(name), inviter:profiles!project_invitations_inviter_id_fkey(display_name, username)').eq('invitee_id', user.id).eq('state', 'pending').then(({ data, error: loadError }) => {
      if (loadError) setError(loadError.message)
      setInvites((data ?? []).map((item: any) => { const project = Array.isArray(item.project) ? item.project[0] : item.project; const inviter = Array.isArray(item.inviter) ? item.inviter[0] : item.inviter; return { id: item.id, projectId: item.project_id, projectName: project?.name || 'Project', inviterName: inviter?.display_name || inviter?.username || 'A teammate' } }))
    })
  }, [user])
  const respond = async (invite: Invitation, state: 'accepted' | 'rejected') => {
    if (!supabase) return
    setError('')
    setRespondingId(invite.id)
    const { error: updateError } = await supabase.from('project_invitations').update({ state }).eq('id', invite.id).eq('invitee_id', user?.id ?? '')
    if (updateError) {
      setError(updateError.message)
      setRespondingId(null)
      return
    }
    setInvites(current => current.filter(item => item.id !== invite.id))
    setRespondingId(null)
    if (state === 'accepted') await onAccepted(invite.projectId)
  }
  if (!invites.length && !error) return null
  return <div className="content-card invite-inbox"><div className="eyebrow">Team invitations</div>{error && <div className="form-message error-message">{error}</div>}{invites.length > 0 && <><h2>You’ve been invited to collaborate.</h2>{invites.map(invite => <div className="invite-inbox-row" key={invite.id}><div><strong>{invite.projectName}</strong><span>{invite.inviterName} invited you to join.</span></div><div className="invite-actions"><button className="button button-quiet button-small" disabled={respondingId === invite.id} onClick={() => void respond(invite, 'rejected')}>Decline</button><button className="button button-primary button-small" disabled={respondingId === invite.id} onClick={() => void respond(invite, 'accepted')}>{respondingId === invite.id ? 'Accepting…' : 'Accept'}</button></div></div>)}</>}</div>
}

function TaskCreateModal({ projectId, members, currentUserId, onClose, onCreate }: { projectId: string; members: ProjectMember[]; currentUserId: string; onClose: () => void; onCreate: (draft: TaskDraft) => Promise<{ error?: string }> }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [dueDate, setDueDate] = useState('')
  const [assigneeId, setAssigneeId] = useState(currentUserId)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    setError('')
    const valid = taskSchema.safeParse({ title, description, priority, dueDate: dueDate || undefined })
    if (!valid.success) { setError(valid.error.issues[0]?.message ?? 'Check the task details.'); return }
    setSaving(true)
    const result = await onCreate({ projectId, title: valid.data.title, description: valid.data.description, priority: valid.data.priority, dueDate: valid.data.dueDate, assigneeId })
    setSaving(false)
    if (result.error) setError(result.error)
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal task-modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><div className="eyebrow">New task</div><h2>Make the next step clear.</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div><label>Task title<input autoFocus value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Draft the project brief" /></label><label>Description <span className="label-optional">optional</span><textarea value={description} onChange={event => setDescription(event.target.value)} placeholder="Add useful context for the person doing the work." /></label><div className="task-modal-grid"><label>Assign to<select value={assigneeId} onChange={event => setAssigneeId(event.target.value)}>{members.map(member => <option key={member.userId} value={member.userId}>{member.name} (@{member.username || 'member'})</option>)}</select></label><label>Priority<select value={priority} onChange={event => setPriority(event.target.value as 'low' | 'medium' | 'high')}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div><label>Due date <span className="label-optional">optional</span><input type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} /></label>{error && <div className="form-message error-message">{error}</div>}<div className="modal-actions"><button className="button button-quiet" disabled={saving} onClick={onClose}>Cancel</button><button className="button button-primary" disabled={!title.trim() || !assigneeId || saving} onClick={() => void submit()}>{saving ? 'Creating…' : 'Create task'} <ArrowRight size={16} /></button></div></div></div>
}

function InviteModal({ projectId, onClose, onInvite }: { projectId: string; onClose: () => void; onInvite: (projectId: string, username: string) => Promise<{ error?: string }> }) {
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async () => { setError(''); setSaving(true); const result = await onInvite(projectId, username); setSaving(false); if (result.error) setError(result.error); else onClose() }
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><div className="eyebrow">Team project</div><h2>Invite a teammate.</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div><p className="modal-copy">Invite someone who already has a TaskFlow account by their username.</p><label>Username<div className="input-prefix"><span>@</span><input autoFocus value={username} onChange={event => setUsername(event.target.value.toLowerCase())} placeholder="friend_username" /></div></label>{error && <div className="form-message error-message">{error}</div>}<div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={!username.trim() || saving} onClick={() => void submit()}>{saving ? 'Sending…' : 'Send invitation'} <ArrowRight size={16} /></button></div></div></div>
}

function CreateProjectModal({ onClose, onCreate }: { onClose: () => void; onCreate: (project: Project) => Promise<{ error?: string }> }) {
  const [name, setName] = useState('')
  const [type, setType] = useState<'team' | 'individual'>('team')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    setError('')
    setSaving(true)
    const result = await onCreate({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, description: type === 'team' ? 'A new shared project ready for good work.' : 'A focused personal project.', type, progress: 0, taskCount: 0, memberCount: 1, color: 'orange', initials: name.slice(0, 2).toUpperCase() })
    setSaving(false)
    if (result.error) setError(result.error)
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><div className="eyebrow">New project</div><h2>Start with a clear brief.</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div><label>Project name<input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Campus Atlas" /></label><label>What kind of project is this?<div className="type-options"><button type="button" className={type === 'team' ? 'selected' : ''} onClick={() => setType('team')}><Users size={18} /><strong>Team</strong><span>Invite people and move together.</span></button><button type="button" className={type === 'individual' ? 'selected' : ''} onClick={() => setType('individual')}><Target size={18} /><strong>Individual</strong><span>Keep a focused personal project.</span></button></div></label>{error && <div className="form-message error-message">Couldn’t create project: {error}</div>}<div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Cancel</button><button type="button" className="button button-primary" disabled={!name.trim() || saving} onClick={() => void submit()}>{saving ? 'Creating…' : 'Create project'} {!saving && <ArrowRight size={16} />}</button></div></div></div>
}

export default App
