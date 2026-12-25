import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Mail, Phone } from 'lucide-react'
import SocialIcon from './SocialIcon'
import seed from './seed.json'
import type { PortfolioContent } from './types'
import './index.css'
import './App.css'
import './about.css'

const API = 'http://127.0.0.1:5175/api'
const currentYear = new Date().getFullYear()

export default function AboutPage() {
  const [content, setContent] = useState(seed as PortfolioContent)
  const [serviceError, setServiceError] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`${API}/content`)
      .then(async response => {
        if (!response.ok) throw new Error('Unable to load public portfolio content.')
        return response.json() as Promise<PortfolioContent>
      })
      .then(value => active && setContent({ ...value, aboutText: value.aboutText || seed.aboutText }))
      .catch(() => active && setServiceError(true))
    return () => { active = false }
  }, [])

  const experiences = content.experiences
  const projects = content.projects.filter(project => project.published)
  return <div className="app-shell about-page">
    {serviceError && <div className="service-warning">The content service is unavailable. Showing the included sample profile.</div>}
    <header className="public-header">
      <a href="/"><div className="brand"><span className="brand-mark">{initials(content.profile.fullName)}</span><strong>{content.profile.fullName}</strong></div></a>
      <nav className="about-nav"><a href="/">Home</a><a href="/#projects">Projects</a><a href="/#contact">Contact</a></nav>
    </header>
    <main>
      <section className="about-hero">
        <div className="about-photo-frame"><img src={content.profile.image || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85'} alt={content.profile.fullName} /></div>
        <div className="about-intro">
          <a className="back-link about-back" href="/"><ArrowLeft size={14} /> Back to portfolio</a>
          <span className="about-kicker">ABOUT ME · CAREER PROFILE</span>
          <h1>{content.profile.fullName}</h1>
          <h2>{content.profile.headline}</h2>
          <p>{content.aboutText}</p>
          {content.cvSummary && <p>{content.cvSummary}</p>}
          <div className="about-contact">
            {content.profile.email && <a href={`mailto:${content.profile.email}`}><Mail size={14} />{content.profile.email}</a>}
            {content.profile.phone && <a href={`tel:${content.profile.phone}`}><Phone size={14} />{content.profile.phone}</a>}
          </div>
          <div className="social-links">{content.profile.socials.filter(item => item.url).map(item => <a href={item.url} key={item.id} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label}><SocialIcon label={item.label} /></a>)}</div>
        </div>
      </section>

      <section className="about-summary section-container">
        <div><span className="about-kicker">CAREER AT A GLANCE</span><h2>A track record of turning complex problems into dependable software.</h2></div>
        <div className="about-stats"><div><strong>{experiences.length}+</strong><span>Career roles</span></div><div><strong>{projects.length}+</strong><span>Published projects</span></div><div><strong>{content.skills.length}+</strong><span>Core skills</span></div></div>
      </section>

      <section className="about-content-grid section-container">
        <div className="about-experience">
          <span className="about-kicker">PROFESSIONAL EXPERIENCE</span><h2>Where I’ve made an impact</h2>
          {experiences.map(item => <article className="about-role" key={item.id}><time>{item.period}</time><h3>{item.role}</h3><strong>{item.company}</strong><p>{item.description}</p></article>)}
        </div>
        <aside className="about-skills">
          <span className="about-kicker">TECHNICAL TOOLKIT</span><h2>Skills I bring</h2>
          <div className="about-skill-list">{content.skills.map(skill => <span key={skill.id}>{skill.name}<small>{skill.category}</small></span>)}</div>
          <div className="about-approach"><h3>How I work</h3><p>I value clear communication, pragmatic architecture and measurable outcomes. I enjoy working across product and engineering to deliver software that is reliable, maintainable and genuinely useful.</p></div>
        </aside>
      </section>
      <section className="about-cta"><span className="about-kicker">LET’S CONNECT</span><h2>Have a role or project in mind?</h2><p>I’m always glad to hear about thoughtful teams and challenging problems.</p><a className="button primary" href={`mailto:${content.profile.email}`}>Get in touch <ArrowUpRight size={14} /></a></section>
    </main>
    <footer className="public-footer">
      <a href="/" aria-label="Back to portfolio"><div className="brand"><span className="brand-mark">{initials(content.profile.fullName)}</span><strong>{content.profile.fullName}</strong></div></a>
      <span>© {currentYear} {content.profile.fullName}. Built with care.</span>
      <div className="about-footer-links"><a href="/">Home</a><a href="/#projects">Projects</a><a href="/#contact">Contact</a></div>
      <div className="social-links">{content.profile.socials.filter(item => item.url).map(item => <a href={item.url} key={item.id} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label}><SocialIcon label={item.label} /></a>)}</div>
    </footer>
  </div>
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase() || 'P'
}
