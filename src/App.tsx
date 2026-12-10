import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Bell, BookOpen, Boxes, CalendarDays, Check, ChevronDown, CircleHelp, ClipboardList,
  Clock3, FolderKanban, Gauge, GitBranch, LayoutDashboard, ListTodo, Menu, MoreHorizontal, Plus,
  Search, Settings, Sparkles, Target, Users, X, Zap,
} from 'lucide-react'
import { activity as seedActivity, projects as seedProjects, tasks as seedTasks } from './data'
import type { Project, Task, TaskStatus } from './types'
import { useAuth } from './lib/auth'
import { authSchema, signupSchema, usernameSchema } from './lib/validations'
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

type ProjectRow = { id: string; name: string; description: string; project_type: 'individual' | 'team'; deadline: string | null }
type TaskRowData = { id: string; title: string; description: string; project_id: string; assignee_id: string | null; status: TaskStatus; priority: 'low' | 'medium' | 'high'; due_date: string | null; labels: string[] | null; assignee?: { display_name: string | null; username: string | null } | { display_name: string | null; username: string | null }[] | null }

function projectFromRow(row: ProjectRow, taskRows: TaskRowData[], memberRows: { project_id: string }[]): Project {
  const projectTasks = taskRows.filter(task => task.project_id === row.id)
  const completed = projectTasks.filter(task => task.status === 'completed' || task.status === 'closed').length
  return { id: row.id, name: row.name, description: row.description, type: row.project_type, progress: projectTasks.length ? Math.round((completed / projectTasks.length) * 100) : 0, taskCount: projectTasks.length, memberCount: Math.max(1, memberRows.filter(member => member.project_id === row.id).length), deadline: row.deadline ?? undefined, color: row.project_type === 'team' ? 'blue' : 'violet', initials: row.name.slice(0, 2).toUpperCase() }
}

function taskFromRow(row: TaskRowData): Task {
  const relation = Array.isArray(row.assignee) ? row.assignee[0] : row.assignee
  const displayName = relation?.display_name || relation?.username || 'Unassigned'
  return { id: row.id, title: row.title, description: row.description, projectId: row.project_id, assignee: displayName, assigneeInitials: displayName === 'Unassigned' ? '--' : displayName.slice(0, 2).toUpperCase(), status: row.status, priority: row.priority, due: row.due_date ?? 'No due date', labels: row.labels ?? [] }
}

function AppShell() {
  const [projects, setProjects] = useState(seedProjects)
  const [tasks, setTasks] = useState(seedTasks)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [query, setQuery] = useState('')
  const { user, isConfigured } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const active = navItems.find(item => item.path === location.pathname)?.label ?? (location.pathname.includes('/project') ? 'Projects' : 'Overview')
  const filteredTasks = useMemo(() => tasks.filter(task => task.title.toLowerCase().includes(query.toLowerCase())), [tasks, query])
  const loadSupabaseData = useCallback(async () => {
    if (!supabase || !isConfigured || !user) return
    const [{ data: projectRows }, { data: taskRows }, { data: memberRows }] = await Promise.all([
      supabase.from('projects').select('id, name, description, project_type, deadline').order('created_at', { ascending: false }),
      supabase.from('tasks').select('id, title, description, project_id, assignee_id, status, priority, due_date, labels, assignee:profiles!tasks_assignee_id_fkey(display_name, username)').order('updated_at', { ascending: false }),
      supabase.from('project_members').select('project_id'),
    ])
    if (!projectRows || !taskRows) return
    const safeProjects = projectRows as ProjectRow[]
    const safeTasks = taskRows as unknown as TaskRowData[]
    const safeMembers = (memberRows ?? []) as { project_id: string }[]
    setTasks(safeTasks.map(taskFromRow))
    setProjects(safeProjects.map(project => projectFromRow(project, safeTasks, safeMembers)))
  }, [isConfigured, user])

  useEffect(() => {
    if (!supabase || !isConfigured || !user) return
    const client = supabase
    void loadSupabaseData()
    const channel = client.channel('taskflow-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => void loadSupabaseData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => void loadSupabaseData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_members' }, () => void loadSupabaseData())
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [isConfigured, loadSupabaseData, user])

  const changeTaskStatus = async (taskId: string, status: TaskStatus) => {
    if (supabase && isConfigured) {
      const { error } = await supabase.rpc('transition_task', { target_task: taskId, next_status: status, work_summary: status === 'submitted' ? 'Submitted from the TaskFlow board.' : null })
      if (!error) await loadSupabaseData()
      return
    }
    setTasks(current => current.map(task => task.id === taskId ? { ...task, status } : task))
  }

  const createProject = async (project: Project) => {
    if (supabase && isConfigured && user) {
      const { error } = await supabase.from('projects').insert({ owner_id: user.id, name: project.name, description: project.description, project_type: project.type, deadline: project.deadline ?? null })
      if (error) return
      await loadSupabaseData()
    } else {
      setProjects(current => [project, ...current])
    }
    setShowCreate(false)
    navigate('/app/projects')
  }

  return <div className="app-shell"><aside className={`app-sidebar ${mobileNavOpen ? 'open' : ''}`}><div className="sidebar-top"><Link className="brand" to="/app"><span className="brand-mark">TF</span><span>taskflow</span></Link><button className="icon-button mobile-close" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X size={19} /></button></div><div className="workspace-switcher"><div className="workspace-avatar">A</div><div><strong>Alex's workspace</strong><span>Personal + team</span></div><ChevronDown size={15} /></div><div className="sidebar-label">WORKSPACE</div><nav className="app-nav">{navItems.map(item => <Link key={item.path} className={`app-nav-link ${active === item.label ? 'active' : ''}`} to={item.path} onClick={() => setMobileNavOpen(false)}><item.icon size={18} strokeWidth={active === item.label ? 2.2 : 1.8} /><span>{item.label}</span>{item.label === 'My tasks' && <span className="nav-count">3</span>}</Link>)}</nav><div className="sidebar-label sidebar-label-spaced">YOUR PROJECTS <button className="sidebar-plus" onClick={() => setShowCreate(true)} aria-label="Create project"><Plus size={15} /></button></div><div className="project-mini-list">{projects.map(project => <Link key={project.id} to={`/app/projects/${project.id}`} className="project-mini"><span className={`project-dot ${project.color}`} />{project.name}<span className="mini-project-progress">{project.progress}%</span></Link>)}</div><div className="sidebar-bottom"><Link className="app-nav-link" to="/app/settings"><Settings size={18} /><span>Settings</span></Link><div className="user-card"><div className="avatar avatar-orange">AK</div><div><strong>Alex Kim</strong><span>@alexkim</span></div><MoreHorizontal size={16} /></div></div></aside><div className="app-main"><header className="app-header"><button className="icon-button mobile-menu" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={21} /></button><div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>{active}</strong></div><div className="header-actions"><div className="search-box"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks" /><kbd>⌘ K</kbd></div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span /></button><button className="header-avatar">AK</button></div></header><main className="app-content"><Routes><Route index element={<Dashboard projects={projects} tasks={tasks} onCreate={() => setShowCreate(true)} onStatusChange={changeTaskStatus} />} /><Route path="tasks" element={<TasksPage tasks={filteredTasks} onStatusChange={changeTaskStatus} />} /><Route path="projects" element={<ProjectsPage projects={projects} onCreate={() => setShowCreate(true)} />} /><Route path="projects/:projectId" element={<ProjectDetails projects={projects} tasks={tasks} onStatusChange={changeTaskStatus} />} /><Route path="activity" element={<ActivityPage />} /><Route path="settings" element={<SettingsPage />} /><Route path="*" element={<Navigate to="/app" replace />} /></Routes></main></div>{showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} onCreate={createProject} />}</div>
}

function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) { return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div> }

function Dashboard({ projects, tasks, onCreate, onStatusChange }: { projects: Project[]; tasks: Task[]; onCreate: () => void; onStatusChange: (id: string, status: TaskStatus) => void }) {
  const activeTasks = tasks.filter(task => task.status !== 'completed' && task.status !== 'closed')
  return <><PageHeader eyebrow="Monday · June 16, 2025" title="Good morning, Alex." description="Here’s the shape of your work today." action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> New project</button>} /><section className="stat-grid"><StatCard icon={<Target size={19} />} tone="orange" label="My open tasks" value="3" detail="1 due today" /><StatCard icon={<Check size={19} />} tone="mint" label="Completed this week" value="8" detail="+24% from last week" /><StatCard icon={<Clock3 size={19} />} tone="blue" label="Hours focused" value="14.5" detail="Across 2 projects" /><StatCard icon={<Sparkles size={19} />} tone="violet" label="Team momentum" value="Good" detail="6 tasks moving today" /></section><section className="dashboard-grid"><div className="content-card task-focus-card"><div className="card-heading"><div><div className="eyebrow">Your focus</div><h2>Keep the good work moving.</h2></div><Link className="text-link" to="/app/tasks">View all <ArrowRight size={14} /></Link></div><div className="focus-list">{activeTasks.slice(0, 3).map(task => <TaskRow key={task.id} task={task} onStatusChange={onStatusChange} />)}</div></div><div className="content-card momentum-card"><div className="card-heading"><div><div className="eyebrow">Team momentum</div><h2>Small steps, shared.</h2></div><button className="icon-button"><MoreHorizontal size={18} /></button></div><div className="momentum-chart"><div className="chart-grid"><span /><span /><span /><span /></div><svg viewBox="0 0 480 130" preserveAspectRatio="none"><path d="M0 109 C48 102 55 89 100 96 S154 80 198 86 S252 50 298 69 S350 31 392 48 S445 29 480 13" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" /><path d="M0 109 C48 102 55 89 100 96 S154 80 198 86 S252 50 298 69 S350 31 392 48 S445 29 480 13 V130 H0Z" fill="url(#chartFill)" opacity=".17" /><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#fff" /></linearGradient></defs></svg><div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Today</span></div></div><div className="momentum-foot"><span><i className="live-dot" /> 6 teammates active</span><strong>+18% <small>this week</small></strong></div></div></section><section className="lower-grid"><div><div className="section-heading"><div><div className="eyebrow">Projects</div><h2>Where work lives.</h2></div><Link className="text-link" to="/app/projects">See all <ArrowRight size={14} /></Link></div><div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} />)}</div></div><ActivityCard /></section></>
}

function StatCard({ icon, tone, label, value, detail }: { icon: ReactNode; tone: string; label: string; value: string; detail: string }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></div> }
function TaskRow({ task, onStatusChange }: { task: Task; onStatusChange: (id: string, status: TaskStatus) => void }) { return <div className="task-row"><button className={`task-check ${task.status === 'completed' ? 'checked' : ''}`} onClick={() => onStatusChange(task.id, task.status === 'completed' ? 'in_progress' : 'completed')} aria-label={`Complete ${task.title}`}>{task.status === 'completed' && <Check size={14} />}</button><div className="task-row-copy"><strong>{task.title}</strong><span>{task.projectId === 'atlas' ? 'Campus Atlas' : task.projectId === 'launchpad' ? 'Launchpad' : 'Personal systems'} · <em className={`priority-${task.priority}`}>{task.priority}</em></span></div><span className={`task-due ${task.due === 'Today' ? 'due-today' : ''}`}>{task.due}</span><div className="avatar avatar-small avatar-blue">{task.assigneeInitials}</div><button className="icon-button row-menu"><MoreHorizontal size={16} /></button></div> }
function ProjectCard({ project }: { project: Project }) { return <Link to={`/app/projects/${project.id}`} className="project-card"><div className={`project-symbol ${project.color}`}>{project.initials}</div><div className="project-card-body"><div className="project-card-top"><h3>{project.name}</h3><span className={`project-type ${project.type}`}>{project.type}</span></div><p>{project.description}</p><div className="project-card-meta"><div className="progress-track"><span style={{ width: `${project.progress}%` }} /></div><span>{project.progress}%</span><span className="meta-divider">·</span><span>{project.taskCount} tasks</span></div></div><ArrowRight size={17} className="project-arrow" /></Link> }
function ActivityCard() { return <div className="activity-panel"><div className="section-heading"><div><div className="eyebrow">The trail</div><h2>Recent activity.</h2></div><Link className="text-link" to="/app/activity">Full history <ArrowRight size={14} /></Link></div><div className="activity-list">{seedActivity.slice(0, 4).map(item => <div className="activity-item" key={item.id}><div className={`activity-avatar ${item.color}`}>{item.actorInitials}</div><div className="activity-copy"><p><strong>{item.actor}</strong> {item.action}</p><span>{item.detail}</span></div><time>{item.time}</time></div>)}</div></div> }
function TasksPage({ tasks, onStatusChange }: { tasks: Task[]; onStatusChange: (id: string, status: TaskStatus) => void }) { return <><PageHeader eyebrow="Your queue" title="My tasks" description="The work currently asking for your attention." action={<button className="button button-quiet"><CalendarDays size={16} /> This week <ChevronDown size={15} /></button>} /><div className="task-board">{(['todo', 'in_progress', 'submitted', 'completed'] as TaskStatus[]).map(status => <div className="board-column" key={status}><div className="column-heading"><span className={`column-dot ${status}`} /><h2>{status === 'in_progress' ? 'In progress' : status.replace('_', ' ')}</h2><span>{tasks.filter(task => task.status === status).length}</span></div>{tasks.filter(task => task.status === status).map(task => <BoardTask key={task.id} task={task} onStatusChange={onStatusChange} />)}{tasks.filter(task => task.status === status).length === 0 && <div className="empty-column">Nothing here yet.</div>}</div>)}</div></> }
function BoardTask({ task, onStatusChange }: { task: Task; onStatusChange: (id: string, status: TaskStatus) => void }) { return <article className="board-task"><div className="board-task-top"><span className={`priority-pill ${task.priority}`}>{task.priority}</span><button className="icon-button"><MoreHorizontal size={16} /></button></div><h3>{task.title}</h3><p>{task.description}</p><div className="board-task-bottom"><div className="avatar avatar-small avatar-orange">{task.assigneeInitials}</div><span>{task.due}</span><select value={task.status} onChange={event => onStatusChange(task.id, event.target.value as TaskStatus)} aria-label={`Status for ${task.title}`}><option value="todo">Todo</option><option value="in_progress">In progress</option><option value="submitted">Submitted</option><option value="completed">Completed</option></select></div></article> }
function ProjectsPage({ projects, onCreate }: { projects: Project[]; onCreate: () => void }) { return <><PageHeader eyebrow="Your workspace" title="Projects" description="A calm overview of everything you’re building." action={<button className="button button-primary" onClick={onCreate}><Plus size={17} /> New project</button>} /><div className="projects-toolbar"><div className="view-toggle"><button className="active"><Boxes size={16} /> Cards</button><button><ListTodo size={16} /> List</button></div><span>{projects.length} active projects</span></div><div className="projects-page-grid">{projects.map(project => <ProjectCard key={project.id} project={project} />)}<button className="new-project-card" onClick={onCreate}><span><Plus size={19} /></span><strong>Start a new project</strong><small>Bring a good idea to life.</small></button></div></> }
function ProjectDetails({ projects, tasks, onStatusChange }: { projects: Project[]; tasks: Task[]; onStatusChange: (id: string, status: TaskStatus) => void }) { const { pathname } = useLocation(); const projectId = pathname.split('/').pop() ?? 'atlas'; const project = projects.find(item => item.id === projectId) ?? projects[0]; const projectTasks = tasks.filter(task => task.projectId === project.id); return <><div className="project-detail-head"><Link className="back-link" to="/app/projects">← Projects</Link><div className={`project-symbol large ${project.color}`}>{project.initials}</div><div className="project-detail-title"><div className="eyebrow">{project.type} project</div><h1>{project.name}</h1><p>{project.description}</p></div><button className="button button-quiet"><Users size={16} /> Manage team</button></div><div className="detail-summary"><div><span>Progress</span><strong>{project.progress}%</strong></div><div><span>Open tasks</span><strong>{projectTasks.filter(task => task.status !== 'completed').length}</strong></div><div><span>Members</span><strong>{project.memberCount}</strong></div><div><span>Deadline</span><strong>{project.deadline ?? 'No deadline'}</strong></div></div><div className="project-detail-grid"><div className="content-card"><div className="card-heading"><div><div className="eyebrow">Project board</div><h2>What’s moving</h2></div><button className="button button-primary button-small"><Plus size={15} /> Add task</button></div><div className="detail-task-list">{projectTasks.map(task => <TaskRow key={task.id} task={task} onStatusChange={onStatusChange} />)}</div></div><div className="content-card project-members"><div className="card-heading"><div><div className="eyebrow">People</div><h2>Project team</h2></div><button className="icon-button"><MoreHorizontal size={18} /></button></div><div className="member-list"><Member name="Alex Kim" handle="@alexkim" initials="AK" role="Owner" tone="orange" /><Member name="Maya Chen" handle="@mayac" initials="MC" role="Member" tone="mint" /><Member name="Arjun Rao" handle="@arjunr" initials="AR" role="Member" tone="blue" /></div><button className="invite-button"><Plus size={16} /> Invite by username</button></div></div><div className="content-card detail-activity"><div className="card-heading"><div><div className="eyebrow">Project history</div><h2>Recent activity</h2></div><Link className="text-link" to="/app/activity">See all <ArrowRight size={14} /></Link></div><ActivityCard /></div></> }
function Member({ name, handle, initials, role, tone }: { name: string; handle: string; initials: string; role: string; tone: string }) { return <div className="member-row"><div className={`avatar avatar-${tone}`}>{initials}</div><div><strong>{name}</strong><span>{handle}</span></div><em>{role}</em></div> }
function ActivityPage() { return <><PageHeader eyebrow="A useful trail" title="Activity" description="A chronological record of the work, handoffs, and decisions across your workspace." action={<button className="button button-quiet"><CalendarDays size={16} /> Last 30 days <ChevronDown size={15} /></button>} /><div className="content-card activity-page-card"><div className="activity-filter-row"><div className="filter-chip active">All activity</div><div className="filter-chip">My projects</div><div className="filter-chip">My tasks</div></div><div className="timeline-full">{[...seedActivity, { id: 'a5', actor: 'You', actorInitials: 'AK', action: 'created a project', detail: 'Personal systems', time: 'Jun 12', color: 'orange' }].map(item => <div className="timeline-full-item" key={item.id}><div className={`activity-avatar ${item.color}`}>{item.actorInitials}</div><div className="timeline-full-copy"><p><strong>{item.actor}</strong> {item.action}</p><span>{item.detail}</span></div><time>{item.time}</time></div>)}</div></div></> }
function SettingsPage() {
  const { signOut, isConfigured, user } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('Alex Kim')
  const [username, setUsername] = useState('alexkim')
  const [bio, setBio] = useState('Building useful things with thoughtful people.')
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

  return <><PageHeader eyebrow="Your workspace" title="Settings" description="Keep your profile and workspace preferences up to date." /><div className="settings-layout"><div className="settings-nav"><button className="active"><Users size={17} /> Profile</button><button><Settings size={17} /> Workspace</button><button><Bell size={17} /> Notifications</button></div><div className="content-card settings-card"><div className="settings-section"><div className="profile-large"><div className="avatar avatar-orange">{username.slice(0, 2).toUpperCase() || 'AK'}</div><div><strong>{displayName || 'Your profile'}</strong><span>Profile photo</span></div><button className="button button-quiet button-small">Change</button></div><label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} /></label><label>Username<div className="input-prefix"><span>@</span><input value={username} onChange={event => setUsername(event.target.value.toLowerCase())} /></div></label><label>Bio<textarea value={bio} onChange={event => setBio(event.target.value)} /></label>{message && <div className={`form-message ${messageTone === 'error' ? 'error-message' : 'success-message'}`}>{message}</div>}<div className="settings-actions"><button className="button button-primary" disabled={saving} onClick={saveProfile}>{saving ? 'Saving…' : 'Save changes'}</button><button className="button button-quiet" onClick={async () => { await signOut(); navigate('/') }}>{isConfigured ? 'Sign out' : 'Exit demo'}</button></div></div></div></div></>
}
function CreateProjectModal({ onClose, onCreate }: { onClose: () => void; onCreate: (project: Project) => void }) { const [name, setName] = useState(''); const [type, setType] = useState<'team' | 'individual'>('team'); return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" onMouseDown={event => event.stopPropagation()}><div className="modal-header"><div><div className="eyebrow">New project</div><h2>Start with a clear brief.</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div><label>Project name<input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Campus Atlas" /></label><label>What kind of project is this?<div className="type-options"><button className={type === 'team' ? 'selected' : ''} onClick={() => setType('team')}><Users size={18} /><strong>Team</strong><span>Invite people and move together.</span></button><button className={type === 'individual' ? 'selected' : ''} onClick={() => setType('individual')}><Target size={18} /><strong>Individual</strong><span>Keep a focused personal project.</span></button></div></label><div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={!name.trim()} onClick={() => onCreate({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, description: type === 'team' ? 'A new shared project ready for good work.' : 'A focused personal project.', type, progress: 0, taskCount: 0, memberCount: type === 'team' ? 1 : 1, color: 'orange', initials: name.slice(0, 2).toUpperCase() })}>Create project <ArrowRight size={16} /></button></div></div></div> }

export default App
