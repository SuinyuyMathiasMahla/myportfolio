import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Code2, Menu, X } from 'lucide-react'
import seed from './seed.json'
import type { PortfolioContent, Project } from './types'
import SocialIcon from './SocialIcon'
import './App.css'

const API = 'http://127.0.0.1:5175/api'
const currentYear = new Date().getFullYear()

function usePublicContent() {
  const [content, setContent] = useState(seed as PortfolioContent)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    fetch(`${API}/content`)
      .then(async response => {
        if (!response.ok) throw new Error('Could not load portfolio content.')
        return response.json() as Promise<PortfolioContent>
      })
      .then(value => {
        if (active) setContent({ ...value, aboutText: value.aboutText || seed.aboutText })
      })
      .catch(() => {
        if (active) setLoadError('Showing sample portfolio content because the content service is unavailable.')
      })
    return () => { active = false }
  }, [])

  return { content, loadError }
}

function App() {
  const { content, loadError } = usePublicContent()
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [contactSent, setContactSent] = useState(false)
  const [contactError, setContactError] = useState('')

  const publishedProjects = content.projects.filter(project => project.published)
  const featuredProjects = publishedProjects.slice(0, 3)
  const publishedPosts = content.posts.filter(post => post.published)
  const isProjectsPage = window.location.pathname === '/projects.html'
  const sendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formElement = event.currentTarget
    setContactError('')
    const form = new FormData(formElement)
    try {
      const response = await fetch(`${API}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to send your message.')
      setContactSent(true)
      formElement.reset()
    } catch (error) {
      setContactError(error instanceof Error ? error.message : 'Unable to send your message.')
    }
  }

  if (selectedProject) {
    return <ProjectDetailPage project={selectedProject} onBack={() => {
      setSelectedProject(null)
      window.setTimeout(() => document.getElementById('projects')?.scrollIntoView(), 0)
    }} />
  }

  if (isProjectsPage) {
    return <ProjectsPage content={content} projects={publishedProjects} loadError={loadError} onSelectProject={setSelectedProject} />
  }

  return (
    <div className="app-shell">
      {loadError && <div className="service-warning">{loadError}</div>}
      <header className="public-header">
        <a href="#home" aria-label="Home"><Logo name={content.profile.fullName} /></a>
        <button className="mobile-menu" onClick={() => setMobileOpen(open => !open)} aria-label="Toggle navigation">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={mobileOpen ? 'public-nav open' : 'public-nav'}>
          <a className="nav-active" href="#home" onClick={() => setMobileOpen(false)}>Home</a>
          <a href="/about.html" onClick={() => setMobileOpen(false)}>About</a>
          <a href="#services" onClick={() => setMobileOpen(false)}>Services</a>
          <a href="#projects" onClick={() => setMobileOpen(false)}>Projects</a>
          <a href="#architecture" onClick={() => setMobileOpen(false)}>Architecture</a>
          <a href="#skills" onClick={() => setMobileOpen(false)}>Skills</a>
          <a href="#journey" onClick={() => setMobileOpen(false)}>Journey</a>
          <a href="#contact" onClick={() => setMobileOpen(false)}>Contact</a>
        </nav>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-copy">
            <div className="hero-badge"><span /> FULL-STACK DEVELOPER · CLOUD · SOFTWARE ENGINEERING</div>
            <p className="hero-intro">Hello, I’m <strong>{content.profile.fullName}</strong></p>
            <h1>{content.profile.headline}</h1>
            <p className="hero-role">{content.profile.bio}</p>
            <div className="hero-actions">
              <a className="button primary" href="#projects">View My Work <ArrowRight size={14} /></a>
              <a className="button secondary" href="#contact">Let’s Work Together</a>
            </div>
            <SocialLinks socials={content.profile.socials} />
          </div>
          <div className="portrait-wrap">
            <img src={content.profile.image || fallbackPortrait} alt={content.profile.fullName} />
            <div className="portrait-caption"><span>{content.profile.available ? 'AVAILABLE FOR WORK' : 'CURRENTLY WORKING'}</span><strong>{content.profile.fullName}</strong></div>
          </div>
        </section>

        <section className="services-section content-section" id="services">
          <div className="section-heading">
            <div><span>WHAT I DO</span><h2>Comprehensive Development &amp; Data Solutions</h2></div>
            <span className="section-count">From concept to deployment</span>
          </div>
          <div className="service-grid">{content.skills.slice(0, 6).map((skill, index) => (
            <article className="service-item" key={skill.id}>
              <span className="service-index">{String(index + 1).padStart(2, '0')}</span>
              <div><h3>{skill.category || skill.name}</h3><p>{skill.name}<span> · </span>{skill.level}% proficiency</p></div>
              <span className="service-arrow" aria-hidden="true">↗</span>
            </article>
          ))}</div>
        </section>

        <section className="content-section" id="projects">
          <div className="section-heading">
            <div><span>FEATURED PROJECTS</span><h2>Turning Ideas into Impactful Solutions</h2></div>
            <span className="section-count">{featuredProjects.length}{publishedProjects.length > 3 ? ` of ${publishedProjects.length}` : ''} projects</span>
          </div>
          {featuredProjects.length
            ? <ProjectRows projects={featuredProjects} onSelectProject={project => {
              setSelectedProject(project)
              window.scrollTo({ top: 0 })
            }} />
            : <p className="empty-public">New work is coming soon.</p>}
          {publishedProjects.length > 3 && <div className="projects-more-link"><a className="button secondary" href="/projects.html">See more projects <ArrowRight size={14} /></a></div>}
        </section>

        <section className="stack-grid content-section" id="architecture">
          <div>
            <div className="section-kicker">ARCHITECTURE</div>
            <h2>I Think Beyond the Interface.</h2>
            <p className="architecture-copy">{content.aboutText}</p>
            <ul className="architecture-points"><li>Scalable systems</li><li>Secure by design</li><li>Reliable performance</li></ul>
          </div>
          <div id="skills">
            <div className="section-kicker">TECH STACK</div>
            <h2>Technologies I Work With</h2>
            <div className="skills-display">{content.skills.map((skill, index) => {
              const level = Math.round(Math.min(100, Math.max(0, skill.level)))
              return <article className={`skill-public skill-tone-${index % 5}`} key={skill.id}>
                <span className="skill-icon" aria-hidden="true">{skill.name.slice(0, 1).toUpperCase()}</span>
                <div className="skill-info"><strong>{skill.name}</strong><span>{skill.category}</span></div>
                <span className="skill-ring" style={{ background: `conic-gradient(#08baff ${level}%, #172b50 ${level}%)` }} aria-label={`${level}% proficiency`}><i>{level}</i></span>
              </article>
            })}</div>
          </div>
        </section>

        <section className="content-section journey-section" id="journey">
          <div className="section-heading">
            <div><span>CAREER</span><h2>My Development Journey</h2></div>
            <a href="/about.html">View My Resume <ArrowRight size={14} /></a>
          </div>
          <div className="journey-grid">
            {content.experiences.map((experience, index) => (
              <article className={`role-card ${index === 0 ? 'featured-role' : ''}`} key={experience.id}>
                <span>{experience.period}</span>
                <h3>{experience.role}</h3>
                <strong>{experience.company}</strong>
                <p>{experience.description}</p>
              </article>
            ))}
          </div>
        </section>

        {publishedPosts.length > 0 && <section className="content-section public-writing" id="blog">
          <div className="section-heading"><div><span>NOTES FROM THE FIELD</span><h2>Writing &amp; ideas</h2></div></div>
          <div className="writing-grid">{publishedPosts.map(post => (
            <article className="writing-card" key={post.id}><span>ARTICLE</span><h3>{post.title}</h3><p>{post.excerpt}</p></article>
          ))}</div>
        </section>}

        <section className="contact-band" id="contact">
          <span>LET’S BUILD SOMETHING</span>
          <h2>Have a project or opportunity in mind?</h2>
          <p>Send a note and I’ll get back to you as soon as I can. {content.profile.phone && <a className="contact-phone" href={`tel:${content.profile.phone}`}>{content.profile.phone}</a>}</p>
          {contactSent ? <div className="success-message"><CheckCircle2 size={17} /> Thanks for reaching out. Your message has been received.</div> : (
            <form className="contact-form" onSubmit={sendMessage}>
              <div className="contact-fields">
                <input required name="name" placeholder="Your name" maxLength={100} />
                <input required name="email" type="email" placeholder="Email address" maxLength={200} />
              </div>
              <input name="subject" placeholder="Subject (optional)" maxLength={200} />
              <textarea required name="message" placeholder="Tell me a little about it..." maxLength={5000} />
              {contactError && <div className="form-error">{contactError}</div>}
              <button className="button primary" type="submit">Send message <ArrowRight size={15} /></button>
            </form>
          )}
        </section>
      </main>

      <footer className="public-footer">
        <a href="#home" aria-label="Back to top"><Logo name={content.profile.fullName} /></a>
        <span>© {currentYear} {content.profile.fullName}. Built with care.</span>
        <nav><a href="#home">Home</a><a href="/about.html">About</a><a href="#projects">Projects</a><a href="#contact">Contact</a></nav>
        <SocialLinks socials={content.profile.socials} />
      </footer>

    </div>
  )
}

const fallbackPortrait = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85'

function Logo({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'P'
  return <div className="brand"><span className="brand-mark">{initials}</span><strong>{name}</strong></div>
}

function SocialLinks({ socials }: { socials: PortfolioContent['profile']['socials'] }) {
  return <div className="social-links">{socials.filter(item => item.url.trim()).map(item => (
    <a key={item.id} href={item.url} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label}>
      <SocialIcon label={item.label} />
    </a>
  ))}</div>
}

function ProjectCover({ project, className = '' }: { project: Project; className?: string }) {
  return <div className={`project-visual ${className}`}>
    {project.image ? <img src={project.image} alt="" /> : <div className="project-cover-placeholder"><span>{project.name.split(' ').map(word => word[0]).slice(0, 3).join('')}</span><i></i></div>}
  </div>
}

function ProjectRows({ projects, onSelectProject, className = '' }: {
  projects: Project[]
  onSelectProject: (project: Project) => void
  className?: string
}) {
  return <div className={`project-grid ${className}`} aria-label="Projects">
    {projects.map(project => (
      <article className="project-row" key={project.id}>
        <ProjectCover project={project} className="project-row-cover" />
        <div className="project-row-content">
          <div className="project-meta"><span>{project.category}</span><span>{project.role}</span></div>
          <h3>{project.name}</h3>
          <p className="project-excerpt">
            {project.description.trim().slice(0, 180).trimEnd()}
            {project.description.trim().length > 180 && '… '}
            <button className="see-more" onClick={() => {
              onSelectProject(project)
              window.scrollTo({ top: 0 })
            }}>See more</button>
          </p>
          <div className="project-tags">{project.tags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div>
          <div className="project-actions">
            {project.liveUrl
              ? <a className="button primary" href={project.liveUrl} target="_blank" rel="noreferrer">Live Demo <ArrowUpRight size={14} /></a>
              : <button className="button primary" type="button" disabled title="Live demo link not provided">Live Demo <ArrowUpRight size={14} /></button>}
            {project.repoUrl
              ? <a className="button secondary" href={project.repoUrl} target="_blank" rel="noreferrer"><Code2 size={14} /> Source Code</a>
              : <button className="button secondary" type="button" disabled title="Source code link not provided"><Code2 size={14} /> Source Code</button>}
          </div>
        </div>
      </article>
    ))}
  </div>
}

function ProjectsPage({ content, projects, loadError, onSelectProject }: {
  content: PortfolioContent
  projects: Project[]
  loadError: string
  onSelectProject: (project: Project) => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return <div className="app-shell projects-page-shell">
    {loadError && <div className="service-warning">{loadError}</div>}
    <header className="public-header">
      <a href="/" aria-label="Home"><Logo name={content.profile.fullName} /></a>
      <button className="mobile-menu" onClick={() => setMobileOpen(open => !open)} aria-label="Toggle navigation">
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav className={mobileOpen ? 'public-nav open' : 'public-nav'}>
        <a href="/">Home</a>
        <a href="/about.html">About</a>
        <a className="nav-active" href="#projects" onClick={() => setMobileOpen(false)}>Projects</a>
        <a href="/#contact">Contact</a>
      </nav>
    </header>
    <main>
      <section className="content-section projects-page-list" id="projects">
        <div className="section-heading">
          <div><span>PROJECT ARCHIVE</span><h1>All Projects</h1></div>
          <span className="section-count">{projects.length} projects</span>
        </div>
        {projects.length
          ? <ProjectRows projects={projects} onSelectProject={onSelectProject} className="projects-page-grid" />
          : <p className="empty-public">New work is coming soon.</p>}
      </section>
    </main>
    <footer className="public-footer">
      <a href="/" aria-label="Back to portfolio"><Logo name={content.profile.fullName} /></a>
      <span>© {currentYear} {content.profile.fullName}. Built with care.</span>
      <nav><a href="/">Home</a><a href="/about.html">About</a><a href="#projects">Projects</a><a href="/#contact">Contact</a></nav>
      <SocialLinks socials={content.profile.socials} />
    </footer>
  </div>
}

function ProjectDetailPage({ project, onBack }: { project: Project; onBack: () => void }) {
  return <div className="app-shell project-detail-shell">
    <header className="project-detail-header">
      <button className="project-detail-back" onClick={onBack}><ArrowLeft size={16} /> Back to all projects</button>
      <button className="project-detail-close" onClick={onBack} aria-label="Close project details"><X size={18} /></button>
    </header>
    <main className="project-detail-page">
      <ProjectCover project={project} className="project-detail-cover" />
      <div className="project-detail-content">
        <div className="project-meta"><span>{project.category}</span><span>{project.role}</span></div>
        <h1>{project.name}</h1>
        <p className="project-detail-description">{project.description}</p>
        <div className="case-study-grid">
          {project.problem && <CaseStudy title="The challenge" text={project.problem} />}
          {project.solution && <CaseStudy title="The solution" text={project.solution} />}
          {project.architecture && <CaseStudy title="Architecture" text={project.architecture} />}
          {project.results && <CaseStudy title="Results" text={project.results} />}
        </div>
        {project.subprojects.length > 0 && <section className="subproject-public">
          <h2>Project components</h2>
          <div className="subproject-grid">{project.subprojects.map(subproject => (
            <article key={subproject.id}>
              {subproject.image && <img src={subproject.image} alt="" />}
              <strong>{subproject.title}</strong><p>{subproject.description}</p>
            </article>
          ))}</div>
        </section>}
        <div className="project-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        <div className="project-detail-actions">
          {project.liveUrl && <a className="button primary" href={project.liveUrl} target="_blank" rel="noreferrer">Live project <ArrowUpRight size={14} /></a>}
          {project.repoUrl && <a className="button secondary" href={project.repoUrl} target="_blank" rel="noreferrer"><Code2 size={14} /> Source code</a>}
        </div>
      </div>
    </main>
  </div>
}

function CaseStudy({ title, text }: { title: string; text: string }) {
  return <div><h3>{title}</h3><p>{text}</p></div>
}

export default App
