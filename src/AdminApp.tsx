import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight, BookOpen, BriefcaseBusiness, Check, ChevronRight,
  CircleUserRound, FileText, FolderKanban, LayoutDashboard, LogOut, MessageSquareText,
  Plus, Search, Settings, Sparkles, Trash2, Upload, X,
} from 'lucide-react'
import seed from './seed.json'
import type { BlogPost, CvTemplate, Experience, PortfolioContent, PortfolioProfile, Project, Skill, Subproject } from './types'
import './index.css'
import './App.css'
import './admin.css'

const API = 'http://127.0.0.1:5175/api'
const currentYear = new Date().getFullYear()
type Section = 'Dashboard' | 'Projects' | 'Profile' | 'Skills' | 'Experience' | 'Blog Posts' | 'CV Builder' | 'Inquiries' | 'Settings'
const sections: { name: Section; icon: typeof LayoutDashboard; group?: string }[] = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Projects', icon: FolderKanban, group: 'CONTENT' },
  { name: 'Profile', icon: CircleUserRound },
  { name: 'Skills', icon: Sparkles },
  { name: 'Experience', icon: BriefcaseBusiness },
  { name: 'Blog Posts', icon: BookOpen },
  { name: 'CV Builder', icon: FileText, group: 'TOOLS' },
  { name: 'Inquiries', icon: MessageSquareText },
  { name: 'Settings', icon: Settings },
]
const emptyContent = seed as PortfolioContent

function getToken() {
  return sessionStorage.getItem('portfolio_admin_token') || ''
}

function AdminApp() {
  const [token, setToken] = useState(getToken)
  const [content, setContent] = useState<PortfolioContent>(emptyContent)
  const [active, setActive] = useState<Section>('Dashboard')
  const [loading, setLoading] = useState(Boolean(getToken()))
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let activeRequest = true
    fetch(`${API}/content`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Unable to load portfolio data.')
        return data as PortfolioContent
      })
      .then(data => {
        if (activeRequest) setContent({
          ...data,
          aboutText: data.aboutText || emptyContent.aboutText,
          cvTemplate: data.cvTemplate || emptyContent.cvTemplate,
        })
      })
      .catch(reason => {
        if (!activeRequest) return
        setError(reason instanceof Error ? reason.message : 'Unable to load portfolio data.')
        sessionStorage.removeItem('portfolio_admin_token')
        setToken('')
      })
      .finally(() => activeRequest && setLoading(false))
    return () => { activeRequest = false }
  }, [token])

  const updateContent = async (next: PortfolioContent) => {
    setSaving(true)
    setError('')
    try {
      const response = await fetch(`${API}/content`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(next),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to save changes.')
      setContent(next)
      setNotice('Changes saved and published to the public portfolio.')
      window.setTimeout(() => setNotice(''), 3500)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save changes.')
    } finally {
      setSaving(false)
    }
  }

  if (!token) return <Login onLogin={value => {
    sessionStorage.setItem('portfolio_admin_token', value)
    setToken(value)
    setLoading(true)
    setError('')
  }} error={error} />

  if (loading) return <div className="admin-loading">Loading your portfolio content…</div>

  const renderSection = () => {
    if (active === 'Dashboard') return <Dashboard content={content} setActive={setActive} />
    if (active === 'Projects') return <ProjectsPage projects={content.projects} onSave={projects => updateContent({ ...content, projects })} />
    if (active === 'Profile') return <ProfilePage profile={content.profile} aboutText={content.aboutText} onSave={(profile, aboutText) => updateContent({ ...content, profile, aboutText })} />
    if (active === 'Skills') return <CollectionPage<Skill> title="Skills" description="Manage the tools, technologies and strengths shown on your portfolio." items={content.skills} fields={[{ key: 'name', label: 'Skill name' }, { key: 'category', label: 'Category' }, { key: 'level', label: 'Proficiency (0–100)', kind: 'number' }]} createItem={() => ({ id: '', name: '', category: '', level: 75 })} onSave={skills => updateContent({ ...content, skills })} />
    if (active === 'Experience') return <CollectionPage<Experience> title="Experience" description="Add and maintain the roles visitors see on your profile." items={content.experiences} fields={[{ key: 'role', label: 'Role title' }, { key: 'company', label: 'Company' }, { key: 'period', label: 'Dates' }, { key: 'description', label: 'Description', multiline: true }]} createItem={() => ({ id: '', role: '', company: '', period: '', description: '' })} onSave={experiences => updateContent({ ...content, experiences })} />
    if (active === 'Blog Posts') return <CollectionPage<BlogPost> title="Blog posts" description="Draft posts privately or publish articles to the public portfolio." items={content.posts} fields={[{ key: 'title', label: 'Title' }, { key: 'excerpt', label: 'Short description', multiline: true }, { key: 'content', label: 'Article content', multiline: true }, { key: 'published', label: 'Published', kind: 'boolean' }]} createItem={() => ({ id: '', title: '', excerpt: '', content: '', published: false })} onSave={posts => updateContent({ ...content, posts })} />
    if (active === 'CV Builder') return <CvPage content={content} onSave={(cvSummary, cvTemplate) => updateContent({ ...content, cvSummary, cvTemplate })} />
    if (active === 'Inquiries') return <InquiriesPage content={content} onSave={messages => updateContent({ ...content, messages })} />
    return <SettingsPage onLogout={() => { sessionStorage.removeItem('portfolio_admin_token'); setToken('') }} />
  }

  const Icon = sections.find(item => item.name === active)?.icon || LayoutDashboard
  return <div className="admin-app">
    <aside className="admin-sidebar">
      <a className="sidebar-brand" href="http://localhost:5173/"><span className="brand-mark">{content.profile.fullName.trim().split(/\s+/).slice(0, 2).map(name => name[0]).join('').toUpperCase()}</span><span>Portfolio CMS</span><ArrowUpRight size={13} /></a>
      <nav>
        {sections.map(item => <div key={item.name}>
          {item.group && <div className="nav-label">{item.group}</div>}
          <button className={`admin-nav-item ${active === item.name ? 'active' : ''}`} onClick={() => { setActive(item.name); setError('') }}>
            <item.icon size={16} /><span>{item.name}</span>
            {item.name === 'Inquiries' && content.messages.length > 0 && <b>{content.messages.length}</b>}
          </button>
        </div>)}
      </nav>
      <div className="sidebar-user"><div className="avatar">{content.profile.fullName.split(/\s+/).slice(0, 2).map(name => name[0]).join('')}</div><div><strong>{content.profile.fullName}</strong><small>Portfolio owner</small></div><ChevronRight size={14} /></div>
    </aside>
    <main className="admin-main">
      <header className="admin-topbar">
        <div className="admin-breadcrumb"><span>ADMIN</span><b>/</b><strong>{active}</strong></div>
        <div className="top-actions"><a className="button ghost small" href="http://localhost:5173/" target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> View public site</a><button className="button primary small" onClick={() => setActive('Projects')}><Plus size={14} /> New project</button></div>
      </header>
      <div className="admin-content">
        {notice && <div className="admin-notice"><Check size={15} />{notice}<button onClick={() => setNotice('')}><X size={14} /></button></div>}
        {error && <div className="admin-error">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={14} /></button></div>}
        <div className="admin-page-heading"><div><div className="admin-page-icon"><Icon size={17} /></div><div><h1>{active}</h1><p>{getPageDescription(active)}</p></div></div><span className="autosave-label">{saving ? 'Saving…' : 'Changes save to public site'}</span></div>
        {renderSection()}
      </div>
      <footer className="admin-footer">
        <span>© {currentYear} {content.profile.fullName}</span>
        <a href="http://localhost:5173/" target="_blank" rel="noreferrer">View public portfolio <ArrowUpRight size={12} /></a>
      </footer>
    </main>
  </div>
}

function getPageDescription(section: Section) {
  return ({
    Dashboard: 'A quick view of your portfolio activity and published content.',
    Projects: 'Create project case studies and nested subprojects for visitors to preview.',
    Profile: 'Update the profile, portrait and external social links shown on your home page.',
    Skills: 'Edit your technology toolkit and proficiency levels.',
    Experience: 'Manage your work history and career highlights.',
    'Blog Posts': 'Write, edit and publish articles on your public site.',
    'CV Builder': 'Edit your summary and preview a print-ready CV.',
    Inquiries: 'Read messages submitted by visitors through the portfolio contact form.',
    Settings: 'Account access and portfolio tools.',
  })[section]
}

function Login({ onLogin, error }: { onLogin: (token: string) => void; error: string }) {
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(error)
  const [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to sign in.')
      onLogin(result.token)
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Unable to sign in. Make sure the API server is running.')
    } finally {
      setBusy(false)
    }
  }
  return <main className="login-screen"><form className="login-card" onSubmit={submit}>
    <div className="brand"><span className="brand-mark">AM</span><span>Portfolio CMS</span></div>
    <span className="eyebrow">ADMIN ACCESS</span><h1>Sign in</h1>
    <p>Manage your profile, projects and published content.</p>
    <label>Admin password<input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your admin password" /></label>
    {message && <div className="form-error">{message}</div>}
    <button className="button primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowUpRight size={15} /></button>
    <a className="back-link" href="http://localhost:5173/">← Open public portfolio</a>
  </form></main>
}

function Dashboard({ content, setActive }: { content: PortfolioContent; setActive: (section: Section) => void }) {
  const published = content.projects.filter(project => project.published).length
  return <>
    <div className="metrics">
      <Metric icon={<FolderKanban />} label="Projects" value={String(content.projects.length)} detail={`${published} published`} />
      <Metric icon={<Sparkles />} label="Skills" value={String(content.skills.length)} detail="Across your toolkit" />
      <Metric icon={<FileText />} label="Blog posts" value={String(content.posts.length)} detail={`${content.posts.filter(post => post.published).length} published`} />
      <Metric icon={<MessageSquareText />} label="Inquiries" value={String(content.messages.length)} detail="Visitor messages" />
    </div>
    <div className="admin-dashboard-grid">
      <section className="admin-panel">
        <PanelHeading title="Recent projects" action="Manage projects" onClick={() => setActive('Projects')} />
        {content.projects.slice(0, 5).map(project => <div className="admin-list-row" key={project.id}><div className="admin-project-thumb">{project.image ? <img src={project.image} alt="" /> : <FolderKanban size={16} />}</div><div className="admin-list-main"><strong>{project.name}</strong><small>{project.category}</small></div><span className={`status ${project.published ? 'published' : 'draft'}`}><i />{project.published ? 'Published' : 'Draft'}</span></div>)}
        {content.projects.length === 0 && <Empty text="No projects yet. Add the first case study." />}
      </section>
      <section className="admin-panel">
        <PanelHeading title="Recent inquiries" action="View inbox" onClick={() => setActive('Inquiries')} />
        {content.messages.slice(-4).reverse().map(message => <div className="inquiry-preview" key={message.id}><div className="inquiry-heading"><strong>{message.name}</strong><time>{new Date(message.createdAt).toLocaleDateString()}</time></div><span>{message.subject}</span><p>{message.message}</p></div>)}
        {content.messages.length === 0 && <Empty text="Visitor inquiries will appear here." />}
      </section>
    </div>
  </>
}

function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <article className="metric"><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div><div className="metric-icon">{icon}</div></article>
}

function PanelHeading({ title, action, onClick }: { title: string; action: string; onClick: () => void }) {
  return <div className="panel-heading"><h2>{title}</h2><button className="text-button" onClick={onClick}>{action} <ArrowUpRight size={12} /></button></div>
}

function Empty({ text }: { text: string }) {
  return <div className="admin-empty"><FolderKanban size={20} /><p>{text}</p></div>
}

function ProjectsPage({ projects, onSave }: { projects: Project[]; onSave: (projects: Project[]) => void }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Project | null | undefined>(undefined)
  const filtered = useMemo(() => projects.filter(project => `${project.name} ${project.category}`.toLowerCase().includes(query.toLowerCase())), [projects, query])
  const saveProject = (project: Project) => {
    const updated = editing ? projects.map(item => item.id === project.id ? project : item) : [...projects, project]
    onSave(updated)
    setEditing(undefined)
  }
  const remove = (id: string) => {
    if (window.confirm('Delete this project and its subprojects?')) onSave(projects.filter(project => project.id !== id))
  }
  return <section className="admin-panel projects-panel">
    <div className="panel-heading"><h2>All projects <span className="heading-count">{projects.length}</span></h2><div className="panel-tools"><label className="search-box"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search projects" /></label><button className="button primary small" onClick={() => setEditing(null)}><Plus size={14} /> Add project</button></div></div>
    {filtered.length > 0 ? <div className="project-admin-list">{filtered.map(project => <article className="project-admin-row" key={project.id}>
      <div className="admin-project-thumb large">{project.image ? <img src={project.image} alt="" /> : <FolderKanban size={17} />}</div>
      <div className="admin-list-main"><strong>{project.name}</strong><small>{project.category} · {project.subprojects.length} subprojects</small><span className={`status ${project.published ? 'published' : 'draft'}`}><i />{project.published ? 'Published to public site' : 'Draft — hidden from visitors'}</span></div>
      <div className="row-actions"><button title={project.published ? 'Unpublish' : 'Publish'} onClick={() => onSave(projects.map(item => item.id === project.id ? { ...item, published: !item.published } : item))}><Upload size={15} /></button><button title="Edit project" onClick={() => setEditing(project)}><Settings size={15} /></button><button title="Delete project" onClick={() => remove(project.id)}><Trash2 size={15} /></button></div>
    </article>)}</div> : <Empty text={query ? 'No matching projects.' : 'No projects yet. Create your first project.'} />}
    {editing !== undefined && <ProjectEditor project={editing} onClose={() => setEditing(undefined)} onSave={saveProject} />}
  </section>
}

function ProjectEditor({ project, onClose, onSave }: { project: Project | null; onClose: () => void; onSave: (project: Project) => void }) {
  const [draft, setDraft] = useState<Project>(project ? structuredClone(project) : newProject())
  const [subTitle, setSubTitle] = useState('')
  const [subDescription, setSubDescription] = useState('')
  const [imageError, setImageError] = useState('')
  const set = (key: keyof Project, value: string | string[] | boolean | Subproject[]) => setDraft(valueDraft => ({ ...valueDraft, [key]: value }))
  const imageUpload = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setImageError('Choose an image file.')
    if (file.size > 2 * 1024 * 1024) return setImageError('Images must be 2 MB or smaller.')
    setImageError('')
    set('image', await fileToDataUrl(file))
  }
  const addSubproject = () => {
    if (!subTitle.trim() || !subDescription.trim()) return
    set('subprojects', [...draft.subprojects, { id: createId(), title: subTitle.trim(), description: subDescription.trim(), image: '' }])
    setSubTitle('')
    setSubDescription('')
  }
  const updateSubproject = (index: number, patch: Partial<Subproject>) => set('subprojects', draft.subprojects.map((item, current) => current === index ? { ...item, ...patch } : item))
  const deleteSubproject = (index: number) => set('subprojects', draft.subprojects.filter((_, current) => current !== index))
  return <Modal title={project ? 'Edit project' : 'Create project'} onClose={onClose} wide>
    <form className="editor-form" onSubmit={event => { event.preventDefault(); onSave({ ...draft, id: draft.id || createId() }) }}>
      <div className="form-grid">
        <Field label="Project name" required value={draft.name} onChange={value => set('name', value)} />
        <Field label="Category" value={draft.category} onChange={value => set('category', value)} placeholder="e.g. Cloud Platform" />
        <Field label="My role" value={draft.role} onChange={value => set('role', value)} placeholder="e.g. Full-stack" />
        <Field label="Tags (comma separated)" value={draft.tags.join(', ')} onChange={value => set('tags', value.split(',').map(tag => tag.trim()).filter(Boolean))} />
        <Field label="Short project summary" multiline required value={draft.description} onChange={value => set('description', value)} className="full" />
        <Field label="Problem / challenge" multiline value={draft.problem} onChange={value => set('problem', value)} />
        <Field label="Solution" multiline value={draft.solution} onChange={value => set('solution', value)} />
        <Field label="Architecture / technology" multiline value={draft.architecture} onChange={value => set('architecture', value)} />
        <Field label="Results" multiline value={draft.results} onChange={value => set('results', value)} />
        <Field label="Live project URL" value={draft.liveUrl} onChange={value => set('liveUrl', value)} placeholder="https://" />
        <Field label="Repository URL" value={draft.repoUrl} onChange={value => set('repoUrl', value)} placeholder="https://" />
      </div>
      <div className="image-upload-row">
        <div>{draft.image ? <img className="upload-preview" src={draft.image} alt="Project preview" /> : <div className="upload-placeholder"><Upload size={18} /></div>}</div>
        <label className="upload-button">Upload project cover<input type="file" accept="image/*" onChange={event => void imageUpload(event.target.files?.[0])} /></label>
        {draft.image && <button className="text-button" type="button" onClick={() => set('image', '')}>Remove image</button>}
        <span className="field-hint">JPG, PNG or WebP · max 2 MB</span>
      </div>
      {imageError && <div className="form-error">{imageError}</div>}
      <section className="nested-editor">
        <div className="nested-heading"><div><h3>Subprojects</h3><p>Break a large project into smaller systems or features to show in the public preview.</p></div><span>{draft.subprojects.length}</span></div>
        {draft.subprojects.map((item, index) => <div className="nested-item" key={item.id}>
          <Field label="Subproject title" value={item.title} onChange={value => updateSubproject(index, { title: value })} />
          <Field label="Description" value={item.description} onChange={value => updateSubproject(index, { description: value })} />
          <button type="button" className="danger-icon" onClick={() => deleteSubproject(index)} aria-label="Remove subproject"><Trash2 size={15} /></button>
        </div>)}
        <div className="subproject-add"><Field label="New subproject title" value={subTitle} onChange={setSubTitle} /><Field label="Short description" value={subDescription} onChange={setSubDescription} /><button type="button" className="button secondary small" onClick={addSubproject}><Plus size={13} /> Add subproject</button></div>
      </section>
      <label className="toggle-row"><input type="checkbox" checked={draft.published} onChange={event => set('published', event.target.checked)} /><span>Publish this project on the public portfolio</span></label>
      <div className="modal-actions"><button type="button" className="button ghost" onClick={onClose}>Cancel</button><button className="button primary" disabled={!draft.name.trim() || !draft.description.trim()}><Check size={14} />{project ? 'Save changes' : 'Create project'}</button></div>
    </form>
  </Modal>
}

function newProject(): Project {
  return { id: '', name: '', category: '', role: '', description: '', problem: '', solution: '', architecture: '', results: '', image: '', tags: [], liveUrl: '', repoUrl: '', published: false, subprojects: [] }
}

function ProfilePage({ profile, aboutText, onSave }: { profile: PortfolioProfile; aboutText: string; onSave: (profile: PortfolioProfile, aboutText: string) => void }) {
  const [draft, setDraft] = useState(structuredClone(profile))
  const [draftAboutText, setDraftAboutText] = useState(aboutText)
  const [newLabel, setNewLabel] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [imageError, setImageError] = useState('')
  const update = (key: keyof PortfolioProfile, value: string | boolean | PortfolioProfile['socials']) => setDraft(current => ({ ...current, [key]: value }))
  const setPortrait = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setImageError('Choose an image file.')
    if (file.size > 2 * 1024 * 1024) return setImageError('Images must be 2 MB or smaller.')
    setImageError('')
    update('image', await fileToDataUrl(file))
  }
  return <section className="admin-panel profile-editor">
    <div className="panel-heading"><h2>Public profile</h2><span className="panel-note">Visible on the home page</span></div>
    <div className="profile-form">
      <div className="profile-form-main">
        <div className="form-grid">
          <Field label="Display name" required value={draft.fullName} onChange={value => update('fullName', value)} />
          <Field label="Professional headline" value={draft.headline} onChange={value => update('headline', value)} />
          <Field label="Email address" type="email" value={draft.email} onChange={value => update('email', value)} />
          <Field label="Phone number" type="tel" value={draft.phone} onChange={value => update('phone', value)} placeholder="+1 555 010 2048" />
          <Field label="Short bio (home page)" multiline value={draft.bio} onChange={value => update('bio', value)} className="full" />
          <Field label="About me (About page and architecture section)" multiline value={draftAboutText} onChange={setDraftAboutText} className="full" />
        </div>
        <label className="toggle-row"><input type="checkbox" checked={draft.available} onChange={event => update('available', event.target.checked)} /><span>Show that I’m open to opportunities</span></label>
      </div>
      <div className="profile-photo-card">
        {draft.image ? <img src={draft.image} alt="Profile preview" /> : <div className="upload-placeholder"><CircleUserRound size={25} /></div>}
        <label className="upload-button">Change portrait<input type="file" accept="image/*" onChange={event => void setPortrait(event.target.files?.[0])} /></label>
        {imageError && <small className="form-error">{imageError}</small>}
      </div>
      <div className="social-editor">
        <div className="nested-heading"><div><h3>Social links</h3><p>Add GitHub, LinkedIn and other public handles.</p></div><span>{draft.socials.length}</span></div>
        {draft.socials.map((social, index) => <div className="social-row" key={social.id}>
          <Field label="Label" value={social.label} onChange={value => update('socials', draft.socials.map((item, n) => n === index ? { ...item, label: value } : item))} />
          <Field label="Profile URL" value={social.url} onChange={value => update('socials', draft.socials.map((item, n) => n === index ? { ...item, url: value } : item))} placeholder="https://" />
          <button type="button" className="danger-icon" onClick={() => update('socials', draft.socials.filter((_, n) => n !== index))} aria-label="Remove social link"><Trash2 size={15} /></button>
        </div>)}
        <div className="social-add"><Field label="New handle label" value={newLabel} onChange={setNewLabel} placeholder="e.g. Mastodon" /><Field label="Profile URL" value={newUrl} onChange={setNewUrl} placeholder="https://" /><button className="button secondary small" type="button" onClick={() => { if (!newLabel.trim() || !newUrl.trim()) return; update('socials', [...draft.socials, { id: createId(), label: newLabel.trim(), url: newUrl.trim() }]); setNewLabel(''); setNewUrl('') }}><Plus size={13} /> Add link</button></div>
      </div>
      <div className="profile-save"><button className="button primary" onClick={() => onSave(draft, draftAboutText)} disabled={!draft.fullName.trim()}><Check size={14} />Save profile</button></div>
    </div>
  </section>
}

type FieldConfig<T> = { key: keyof T; label: string; multiline?: boolean; kind?: 'text' | 'number' | 'boolean' }
function CollectionPage<T extends { id: string }>({ title, description, items, fields, createItem, onSave }: {
  title: string; description: string; items: T[]; fields: FieldConfig<T>[]; createItem: () => T; onSave: (items: T[]) => void
}) {
  const [editing, setEditing] = useState<T | null | undefined>(undefined)
  const [query, setQuery] = useState('')
  const filtered = items.filter(item => fields.map(field => String(item[field.key] ?? '')).join(' ').toLowerCase().includes(query.toLowerCase()))
  const labelKey = fields[0]?.key
  const update = (item: T) => {
    onSave(items.some(current => current.id === item.id) ? items.map(current => current.id === item.id ? item : current) : [...items, item])
    setEditing(undefined)
  }
  const remove = (id: string) => {
    if (window.confirm(`Delete this ${title.toLowerCase().replace(/s$/, '')}?`)) onSave(items.filter(item => item.id !== id))
  }
  return <section className="admin-panel collection-panel">
    <div className="panel-heading"><h2>{title} <span className="heading-count">{items.length}</span></h2><div className="panel-tools"><label className="search-box"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}`} /></label><button className="button primary small" onClick={() => setEditing(null)}><Plus size={14} />Add {title.replace(/s$/, '').toLowerCase()}</button></div></div>
    <p className="collection-intro">{description}</p>
    {filtered.map(item => <article className="collection-row" key={item.id}>
      <div className="collection-row-info"><strong>{String(item[labelKey!] ?? 'Untitled')}</strong><small>{fields.slice(1, 3).map(field => `${field.label}: ${String(item[field.key] ?? '')}`).join(' · ')}</small></div>
      {typeof Reflect.get(item, 'published') === 'boolean' && <span className={`status ${Reflect.get(item, 'published') ? 'published' : 'draft'}`}><i />{Reflect.get(item, 'published') ? 'Published' : 'Draft'}</span>}
      <div className="row-actions"><button title="Edit" onClick={() => setEditing(structuredClone(item))}><Settings size={15} /></button><button title="Delete" onClick={() => remove(item.id)}><Trash2 size={15} /></button></div>
    </article>)}
    {filtered.length === 0 && <Empty text={query ? 'No matching entries.' : `No ${title.toLowerCase()} yet.`} />}
    {editing !== undefined && <Modal title={editing ? `Edit ${title.replace(/s$/, '').toLowerCase()}` : `Add ${title.replace(/s$/, '').toLowerCase()}`} onClose={() => setEditing(undefined)}>
      <form className="editor-form" onSubmit={event => {
        event.preventDefault()
        const item = (editing ? structuredClone(editing) : createItem()) as T
        if (!item.id) item.id = createId()
        update(item)
      }}>
        {fields.map(field => <DynamicField key={String(field.key)} field={field} item={editing || createItem()} onValue={value => {
          if (!editing) {
            const draft = createItem()
            Reflect.set(draft, field.key, value)
            setEditing(draft)
          } else {
            setEditing(current => current ? { ...current, [field.key]: value } as T : current)
          }
        }} />)}
        <div className="modal-actions"><button type="button" className="button ghost" onClick={() => setEditing(undefined)}>Cancel</button><button className="button primary"><Check size={14} />Save</button></div>
      </form>
    </Modal>}
  </section>
}

function DynamicField<T extends { id: string }>({ field, item, onValue }: { field: FieldConfig<T>; item: T; onValue: (value: string | number | boolean) => void }) {
  const value = item[field.key]
  if (field.kind === 'boolean') return <label className="toggle-row"><input type="checkbox" checked={Boolean(value)} onChange={event => onValue(event.target.checked)} /><span>{field.label}</span></label>
  return <Field label={field.label} multiline={field.multiline} type={field.kind === 'number' ? 'number' : 'text'} value={String(value ?? '')} onChange={next => onValue(field.kind === 'number' ? Number(next) : next)} />
}

function CvPage({ content, onSave }: { content: PortfolioContent; onSave: (summary: string, template: CvTemplate) => void }) {
  const [summary, setSummary] = useState(content.cvSummary)
  const [template, setTemplate] = useState<CvTemplate>(content.cvTemplate)
  return <div className="cv-admin-grid">
    <section className="admin-panel cv-settings">
      <div className="panel-heading"><h2>CV content</h2></div>
      <label className="field-label">Professional summary<textarea value={summary} onChange={event => setSummary(event.target.value)} /></label>
      <label className="field-label">CV template<select value={template} onChange={event => setTemplate(event.target.value as typeof template)}><option value="classic">Classic — clean one-page</option><option value="professional">Professional — structured</option><option value="sidebar">Sidebar — highlighted contact</option></select></label>
      <p className="field-hint">Your public CV preview uses your profile, skills, recent experience and published projects.</p>
      <button className="button primary" onClick={() => onSave(summary, template)}><Check size={14} />Save CV</button>
      <button className="button secondary" onClick={() => window.print()}><FileText size={14} />Print / save as PDF</button>
    </section>
    <article className={`cv-page cv-page-admin cv-template-${template}`}>
      {template === 'sidebar' ? <div className="cv-sidebar-layout">
        <aside>{content.profile.image ? <img className="cv-sidebar-photo" src={content.profile.image} alt={content.profile.fullName} /> : <div className="cv-initials">{content.profile.fullName.split(/\s+/).slice(0, 2).map(name => name[0]).join('')}</div>}<h3>CONTACT ME</h3><p>{content.profile.phone}</p><p>{content.profile.email}</p>{content.profile.socials.map(item => <p key={item.id}>{item.label}: {item.url}</p>)}</aside>
        <div className="cv-main-column"><header><h1>{content.profile.fullName}</h1><h2>{content.profile.headline}</h2></header>
          <section><h3>ABOUT ME</h3><p>{summary}</p></section>
          <section><h3>JOB EXPERIENCE</h3>{content.experiences.map(item => <CvExperience key={item.id} item={item} />)}</section>
          <section><h3>SKILLS</h3><p>{content.skills.map(skill => `${skill.name} ${skill.level}%`).join(' · ')}</p></section>
          <section><h3>SELECTED PROJECTS</h3>{content.projects.filter(item => item.published).map(item => <div className="cv-preview-experience" key={item.id}><div><strong>{item.name}</strong></div><p>{item.description}</p></div>)}</section>
        </div>
      </div> : <>
        <header className="cv-name-header"><div><h1>{content.profile.fullName}</h1><h2>{content.profile.headline}</h2></div><div className="cv-contact"><span>{content.profile.phone}</span><span>{content.profile.email}</span>{content.profile.socials.map(item => <span key={item.id}>{item.label}: {item.url}</span>)}</div></header>
        <section><h3>{template === 'classic' ? 'ABOUT ME' : 'PROFESSIONAL SUMMARY'}</h3><p>{summary}</p></section>
        <section><h3>WORK EXPERIENCE</h3>{content.experiences.map(item => <CvExperience key={item.id} item={item} />)}</section>
        <section><h3>SKILLS</h3><p>{content.skills.map(skill => skill.name).join(' · ')}</p></section>
        <section><h3>SELECTED PROJECTS</h3>{content.projects.filter(item => item.published).map(item => <div className="cv-preview-experience" key={item.id}><div><strong>{item.name}</strong></div><p>{item.description}</p></div>)}</section>
      </>}
    </article>
  </div>
}

function CvExperience({ item }: { item: Experience }) {
  return <div className="cv-preview-experience"><div><strong>{item.role} — {item.company}</strong><time>{item.period}</time></div><p>{item.description}</p></div>
}

function InquiriesPage({ content, onSave }: { content: PortfolioContent; onSave: (messages: PortfolioContent['messages']) => void }) {
  return <section className="admin-panel inquiry-list">
    <div className="panel-heading"><h2>Visitor inquiries <span className="heading-count">{content.messages.length}</span></h2></div>
    {content.messages.length ? [...content.messages].reverse().map(message => <article key={message.id} className="inquiry-row"><div className="inquiry-heading"><div><strong>{message.name}</strong><a href={`mailto:${message.email}`}>{message.email}</a></div><time>{new Date(message.createdAt).toLocaleString()}</time></div><h3>{message.subject}</h3><p>{message.message}</p><button className="text-button" onClick={() => { if (window.confirm('Delete this inquiry?')) onSave(content.messages.filter(item => item.id !== message.id)) }}><Trash2 size={13} /> Delete inquiry</button></article>) : <Empty text="No inquiries yet. New visitor messages will appear here." />}
  </section>
}

function SettingsPage({ onLogout }: { onLogout: () => void }) {
  return <section className="admin-panel settings-panel">
    <div className="panel-heading"><h2>Admin access</h2></div>
    <div className="settings-card"><div><strong>Portfolio API</strong><p>Content is stored on this machine in a JSON data file and shared between the public and admin ports.</p></div><span className="status published"><i />Connected</span></div>
    <div className="settings-card"><div><strong>Change admin password</strong><p>Set PORTFOLIO_ADMIN_PASSWORD before starting the API server. The development default is “admin”.</p></div></div>
    <button className="button secondary" onClick={onLogout}><LogOut size={14} />Sign out</button>
  </section>
}

function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return <div className="admin-modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className={`admin-modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <header><h2>{title}</h2><button className="modal-close" onClick={onClose} aria-label="Close"><X size={17} /></button></header>
      {children}
    </section>
  </div>
}

function Field({ label, value, onChange, multiline = false, required = false, placeholder = '', type = 'text', className = '' }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; required?: boolean; placeholder?: string; type?: string; className?: string
}) {
  return <label className={`field-label ${className}`}>{label}{multiline ? <textarea required={required} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} /> : <input required={required} type={type} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} />}</label>
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the selected image.'))
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.readAsDataURL(file)
  })
}

export default AdminApp
