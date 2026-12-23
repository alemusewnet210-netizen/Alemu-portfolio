import { useEffect, useState } from 'react'
import Education from './Education'
import Skills from './Skills'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const fallbackTechStack = [
  { name: 'JavaScript', icon: 'JS', aliases: ['javascript'] },
  { name: 'React', icon: '⚛', aliases: ['react'] },
  { name: 'PHP', icon: 'PHP', aliases: ['php'] },
  { name: 'Python', icon: 'Py', aliases: ['python'] },
  { name: 'PostgreSQL', icon: 'PG', aliases: ['postgresql', 'postgres'] },
  { name: 'OpenGL', icon: 'GL', aliases: ['opengl'] },
  { name: 'HTML/CSS', icon: '</>', aliases: ['html', 'css', 'html/css'] },
  { name: 'Git', icon: 'Git', aliases: ['git'] },
]

const normalizeSkill = (name) => name.trim().toLowerCase()

const getTechStack = (skills) => {
  const seen = new Set()
  return skills.filter((skill) => {
    const normalizedName = normalizeSkill(skill.name)
    if (seen.has(normalizedName)) return false
    seen.add(normalizedName)
    return true
  }).map((skill) => ({
    name: skill.name,
    icon: fallbackTechStack.find((technology) =>
      technology.aliases.includes(normalizeSkill(skill.name)),
    )?.icon || '✦',
  }))
}

const profileFacts = [
  { icon: '</>', label: 'Full-Stack Web Developer' },
  { icon: 'BSc', label: 'Computer Science' },
  { icon: 'ML', label: 'Machine Learning & Computer Graphics' },
  { icon: '⌖', label: 'Based in Ethiopia' },
]

export default function AboutPage() {
  const [techStack, setTechStack] = useState(API_ENABLED ? [] : fallbackTechStack)
  const [skillsStatus, setSkillsStatus] = useState(API_ENABLED ? 'loading' : 'ready')
  const [profileImageUrl, setProfileImageUrl] = useState('/profile1.png')

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    fetch(`${API_BASE}/api/portfolio/settings`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load portfolio settings')
        return response.json()
      })
      .then((data) => {
        if (active && typeof data.profileImageUrl === 'string' && data.profileImageUrl) {
          setProfileImageUrl(data.profileImageUrl)
        }
      })
      .catch((error) => {
        if (active) console.warn('Unable to load profile image settings; using the local portrait.', error)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    fetch(`${API_BASE}/api/skills`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load skills')
        return response.json()
      })
      .then((data) => {
        if (!Array.isArray(data.skills) || data.skills.some((skill) => typeof skill.name !== 'string')) {
          throw new Error('Invalid skills response')
        }
        if (active) {
          setTechStack(getTechStack(data.skills))
          setSkillsStatus('ready')
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Unable to load About page skills.', error)
          setSkillsStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="about-page" id="about">
      <section className="about-intro">
        <div className="about-page-container">
          <header className="about-page-header">
            <span className="about-page-badge">ABOUT ME</span>
            <h1>Full-Stack Developer building thoughtful digital experiences.</h1>
            <p>I turn complex requirements into fast, reliable, and easy-to-use web applications.</p>
          </header>

          <div className="about-bio-grid">
            <div className="about-photo-card">
              <img src={profileImageUrl.startsWith('/api/') ? `${API_BASE}${profileImageUrl}` : profileImageUrl} alt="Portrait of Alemu Sewnet" />
            </div>
            <article className="about-bio-card">
              <h2>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 21c.7-4 3-6 7-6s6.3 2 7 6" />
                </svg>
                Alemu Sewnet
              </h2>
              <p>I build user-focused web applications across the full stack, combining clean, responsive interfaces with reliable backend services.</p>
              <p>My work spans React, APIs, and PostgreSQL. I also explore machine learning and computer graphics to bring new ideas into practical projects.</p>
              <ul className="about-facts">
                {profileFacts.map((fact) => (
                  <li key={fact.label}>
                    <span className="about-fact-icon" aria-hidden="true">{fact.icon}</span>
                    <span>{fact.label}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="about-tech-section">
        <div className="about-page-container">
          <header className="about-tech-heading">
            <h2>Tech Stack</h2>
            <p>Tools and technologies I work with</p>
          </header>
          <div className="about-tech-grid">
            {skillsStatus === 'loading' && <p role="status">Loading tech stack…</p>}
            {skillsStatus === 'error' && <p role="alert">Tech stack could not be loaded. Please try again later.</p>}
            {skillsStatus === 'ready' && techStack.length === 0 && <p>No public skills have been added yet.</p>}
            {skillsStatus === 'ready' && techStack.map((technology) => (
              <article className="about-tech-card" key={technology.name}>
                <span className="about-tech-icon" aria-hidden="true">{technology.icon}</span>
                <h3>{technology.name}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>
      <Skills />
      <Education />
    </div>
  )
}
