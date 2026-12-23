import { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const fallbackTechnologies = ['React', 'JavaScript', 'PHP', 'Python', 'MongoDB', 'PostgreSQL', 'OpenGL']

export default function About({ id = 'about', onViewProjects }) {
  const [projectCount, setProjectCount] = useState(API_ENABLED ? null : 7)
  const [technologies, setTechnologies] = useState(API_ENABLED ? [] : fallbackTechnologies)
  const [technologyStatus, setTechnologyStatus] = useState(API_ENABLED ? 'loading' : 'ready')
  const [profileImageUrl, setProfileImageUrl] = useState('/profile1.png')
  const [downloadCvPdf, setDownloadCvPdf] = useState(null)
  const [cvDownloadError, setCvDownloadError] = useState('')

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
          const seen = new Set()
          setTechnologies(data.skills.filter((skill) => {
            const name = skill.name.trim()
            const normalizedName = name.toLowerCase()
            if (!name || seen.has(normalizedName)) return false
            seen.add(normalizedName)
            return true
          }).map((skill) => skill.name))
          setTechnologyStatus('ready')
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Unable to load hero technologies.', error)
          setTechnologyStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [])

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
    fetch(`${API_BASE}/api/portfolio/summary`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load project count')
        return response.json()
      })
      .then((data) => {
        if (active && Number.isSafeInteger(data.projectCount) && data.projectCount >= 0) {
          setProjectCount(data.projectCount)
        }
      })
      .catch((error) => {
        if (active) console.error('Unable to load the project count.', error)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    import('../utils/generateCvPdf.js')
      .then((module) => {
        if (active) setDownloadCvPdf(() => module.downloadCvPdf)
      })
      .catch((error) => {
        console.error('Unable to load the CV PDF generator.', error)
        if (active) setCvDownloadError('The CV could not be prepared. Please try again later.')
      })

    return () => {
      active = false
    }
  }, [])

  const handleDownloadCv = () => {
    if (!downloadCvPdf) return
    setCvDownloadError('')
    try {
      downloadCvPdf()
    } catch (error) {
      console.error('Unable to generate the CV PDF.', error)
      setCvDownloadError('The CV could not be generated. Please try again.')
    }
  }

  return (
    <section id={id} className="hero-section">
      <div className="hero-content page-container">
        <div className="hero-copy">
          <p className="eyebrow"><span className="availability-dot" /> Open to opportunities</p>
          <h1>Alemu Sewnet</h1>
          <p className="hero-headline">Full-Stack Developer <span>|</span> Building Scalable Web Applications</p>
          <p className="hero-bio">
            I&apos;m a Full-Stack Developer focused on building fast, responsive, and reliable web applications from front-end interfaces to back-end APIs and databases.
          </p>
          <ul className="hero-tech-list" aria-label="Technologies">
            {technologies.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
          {technologyStatus === 'loading' && <p role="status">Loading technologies…</p>}
          {technologyStatus === 'error' && <p role="alert">Technologies could not be loaded.</p>}
          <div className="hero-contact-links">
            <a href="mailto:alemusewnet210@gmail.com"><span aria-hidden="true">@</span> alemusewnet210@gmail.com</a>
            <a href="tel:+251932261668"><span aria-hidden="true">↗</span> +251 932 261 668</a>
          </div>
          <div className="about-actions">
            <a
              className="button button-secondary"
              href="#projects"
              onClick={onViewProjects}
              aria-controls="projects"
            >
              View Projects <span aria-hidden="true">↗</span>
            </a>
            <a className="button button-primary" href="#contact">Contact Me <span aria-hidden="true">↗</span></a>
            <button className="button button-secondary" type="button" onClick={handleDownloadCv} disabled={!downloadCvPdf}>
              {downloadCvPdf ? 'Download CV' : 'Preparing CV…'} <span aria-hidden="true">↓</span>
            </button>
            {cvDownloadError && <span className="cv-download-error" role="alert">{cvDownloadError}</span>}
          </div>
          <div className="hero-stats" aria-label="A few quick facts">
            <div><strong>{projectCount ?? '—'}</strong><span>Projects</span></div>
            <div><strong>Full-Stack</strong><span>Developer</span></div>
            <div><strong>100%</strong><span>Passion</span></div>
          </div>
        </div>
        <div className="hero-portrait-wrap">
          <div className="portrait-orbit" aria-hidden="true" />
          <img src={profileImageUrl.startsWith('/api/') ? `${API_BASE}${profileImageUrl}` : profileImageUrl} alt="Portrait of Alemu Sewnet" className="profile-image" />
          <div className="portrait-caption"><span className="portrait-sparkle" aria-hidden="true">✦</span> Building with curiosity</div>
        </div>
      </div>
    </section>
  )
}
