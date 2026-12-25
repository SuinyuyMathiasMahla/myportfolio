export type Subproject = {
  id: string
  title: string
  description: string
  image: string
}

export type Project = {
  id: string
  name: string
  category: string
  role: string
  description: string
  problem: string
  solution: string
  architecture: string
  results: string
  image: string
  tags: string[]
  liveUrl: string
  repoUrl: string
  published: boolean
  subprojects: Subproject[]
}

export type PortfolioProfile = {
  fullName: string
  headline: string
  bio: string
  email: string
  phone: string
  available: boolean
  image: string
  socials: { id: string; label: string; url: string }[]
}

export type Skill = { id: string; name: string; category: string; level: number }
export type Experience = { id: string; role: string; company: string; period: string; description: string }
export type BlogPost = { id: string; title: string; excerpt: string; content: string; published: boolean }
export type ContactMessage = { id: string; name: string; email: string; subject: string; message: string; createdAt: string }
export type CvTemplate = 'classic' | 'professional' | 'sidebar'
export type PortfolioContent = {
  profile: PortfolioProfile
  projects: Project[]
  skills: Skill[]
  experiences: Experience[]
  posts: BlogPost[]
  messages: ContactMessage[]
  aboutText: string
  cvSummary: string
  cvTemplate: CvTemplate
}
