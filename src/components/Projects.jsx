import { useEffect, useRef, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const getImageSource = (value) => (
  typeof value === 'string' && value.startsWith('/api/')
    ? `${API_BASE}${value}`
    : value
)

const projectCatalog = [
  {
    category: 'Web App',
    icon: 'WEB',
    title: 'Hotel Management System',
    description: 'A web application for organizing hotel rooms, guest records, reservations, and billing.',
    technologies: ['HTML', 'CSS', 'JavaScript', 'PHP'],
    features: ['Manage room availability and bookings', 'Maintain guest records', 'Track billing information'],
    outputSummary: 'A hotel operations workflow connecting room status, guest reservations, and billing records.',
  },
  {
    category: 'Machine Learning',
    icon: 'ML',
    title: 'Loan Default Prediction',
    description: 'A machine-learning project that analyzes loan data to estimate default risk and summarize model results.',
    technologies: ['Python', 'Scikit-learn', 'Data Analysis'],
    features: ['Prepare loan data for analysis', 'Train a default-risk classifier', 'Review predictions and model evaluation'],
    outputSummary: 'Loan records are analyzed to produce a default-risk prediction and model evaluation summary.',
  },
  {
    category: 'Graphics',
    icon: 'GL',
    title: 'Student Cafeteria Simulation',
    description: 'A C/C++ and OpenGL graphics project that models a student cafeteria as an interactive visual scene.',
    technologies: ['OpenGL', 'C/C++'],
    features: ['Render a cafeteria environment', 'Represent furniture and seating in the scene', 'Explore the layout through interactive viewing'],
    outputSummary: 'A rendered cafeteria scene demonstrates the environment layout and its modeled objects.',
  },
  {
    category: 'React',
    icon: 'WEB',
    title: 'Dormitory Management System',
    description: 'A web application for organizing dormitory room assignments, resident information, and maintenance requests.',
    technologies: ['React', 'JavaScript', 'HTML', 'CSS'],
    features: ['Track resident records', 'Organize room assignments', 'Record maintenance requests', 'Review room occupancy'],
    outputSummary: 'A dormitory administration view brings together residents, room assignments, and maintenance records.',
  },
  {
    category: 'Academic System',
    icon: 'MAU',
    title: 'MAU Student Department Placement System',
    description: 'An academic placement system for organizing student information and tracking department assignments.',
    technologies: ['Web Application', 'Student Records', 'Department Placement'],
    features: ['Organize student records', 'Track department assignment status', 'Review placement outcomes'],
    outputSummary: 'Student records are associated with department assignments for a clear placement overview.',
  },
  {
    category: 'Web App',
    icon: 'WEB',
    title: 'Registration and Login Form',
    description: 'A responsive React authentication experience backed by Firebase Authentication and Cloud Firestore.',
    technologies: ['React', 'JavaScript', 'Firebase Authentication', 'Cloud Firestore', 'HTML', 'CSS'],
    features: ['Register and sign in with email and password', 'Verify email and request password resets', 'Validate usernames and passwords', 'Store profiles and username reservations in Firestore'],
    outputSummary: 'React interface → Firebase Authentication → Firestore profile and username reservation records.',
    repoUrl: 'https://github.com/alemusewnet210-netizen/CS-registration-and-login-form',
  },
  {
    category: 'Compiler Design',
    icon: 'C',
    title: 'MiniC Compiler Design',
    description: 'A compact compiler-design project demonstrating how source code for a small language can be analyzed.',
    technologies: ['C', 'Compiler Design', 'Lexical Analysis', 'Syntax Parsing'],
    features: ['Process source text through compiler stages', 'Analyze tokens and syntax', 'Report source-level diagnostics'],
    outputSummary: 'MiniC source is examined through lexical and syntax analysis, with diagnostics describing the result.',
  },
]

const getSafeHttpsUrl = (value) => {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

const getLiveProjectUrl = (value) => {
  const safeUrl = getSafeHttpsUrl(value)
  if (!safeUrl) return null
  const url = new URL(safeUrl)
  if (url.hostname === 'github.com' || url.hostname === 'github.io' || url.hostname.endsWith('.github.io')) return null
  return safeUrl
}

const normalizeProjects = (rows) => rows.map((project) => {
  const fallback = projectCatalog.find((entry) => entry.title.toLowerCase() === project.title?.toLowerCase())
  const defaultProject = fallback || {
    category: 'Project',
    icon: '</>',
    technologies: ['Web Application'],
    features: ['Project overview and key details are available here.'],
    outputSummary: project.description || 'Project output details are not available.',
  }

  return {
    ...defaultProject,
    ...project,
    technologies: Array.isArray(project.technologies) && project.technologies.length
      ? project.technologies
      : defaultProject.technologies,
    features: Array.isArray(project.features) && project.features.length
      ? project.features
      : defaultProject.features,
    outputSummary: typeof project.outputSummary === 'string' && project.outputSummary.trim()
      ? project.outputSummary
      : defaultProject.outputSummary,
  }
})

export default function Projects({ visible = true, onViewProjects }) {
  const [databaseProjects, setDatabaseProjects] = useState(API_ENABLED ? [] : null)
  const [loadStatus, setLoadStatus] = useState(API_ENABLED ? 'loading' : 'ready')
  const [selectedProject, setSelectedProject] = useState(null)
  const modalCloseButton = useRef(null)

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    const fetchProjects = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/projects`)
        if (!response.ok) throw new Error('Unable to load saved projects')
        const data = await response.json()
        if (!Array.isArray(data.projects)) throw new Error('Invalid project response')
        if (active) {
          setDatabaseProjects(normalizeProjects(data.projects))
          setLoadStatus('ready')
        }
      } catch (error) {
        if (active) {
          console.error('Unable to load saved projects.', error)
          setLoadStatus('error')
        }
      }
    }

    fetchProjects()
    const refreshInterval = setInterval(fetchProjects, 30 * 1000)
    return () => {
      active = false
      clearInterval(refreshInterval)
    }
  }, [])

  useEffect(() => {
    if (!selectedProject) return undefined

    const previousFocus = document.activeElement
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSelectedProject(null)
    }
    document.addEventListener('keydown', closeOnEscape)
    modalCloseButton.current?.focus()

    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [selectedProject])

  const displayedProjects = databaseProjects ?? projectCatalog
  const closeProjectModal = () => setSelectedProject(null)
  const openProjectModal = (project) => setSelectedProject(project)

  return (
    <section id="projects" className="projects-page">
      <div className="projects-page-container">
        {visible ? (
          <>
            <header className="projects-page-header">
              <span className="projects-page-badge">PORTFOLIO</span>
              <h1>Selected projects and experiments.</h1>
              <p>I build practical solutions that blend software engineering, data-driven thinking, and user-centered design.</p>
            </header>

            {loadStatus === 'loading' && <p role="status">Loading projects…</p>}
            {loadStatus === 'error' && <p role="alert">Projects could not be loaded. Please try again later.</p>}
            {loadStatus === 'ready' && displayedProjects.length === 0 && <p>No public projects have been added yet.</p>}
            <div className="project-list">
              {loadStatus === 'ready' && displayedProjects.map((project) => {
                const liveUrl = getLiveProjectUrl(project.liveUrl)

                return (
                  <article className="project" key={project.id || project.title}>
                    {project.imageUrl && (
                      <img className="project-image" src={getImageSource(project.imageUrl)} alt={`${project.title} preview`} loading="lazy" />
                    )}
                    <div className="project-topline">
                      <span className="project-tag">{project.category}</span>
                    </div>
                    <div className="project-title-row">
                      <span className="project-icon" aria-hidden="true">{project.icon}</span>
                      <h2>{project.title}</h2>
                    </div>
                    <p className="project-description">{project.description}</p>
                    <div className="project-tech">
                      <span className="project-tech-label">Tech:</span>
                      <ul className="technology-list" aria-label={`${project.title} technologies`}>
                        {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
                      </ul>
                    </div>
                    <div className="project-actions">
                      {liveUrl ? (
                        <a className="project-action project-action-primary" href={liveUrl} target="_blank" rel="noopener noreferrer">
                          View Project <span aria-hidden="true">↗</span>
                        </a>
                      ) : (
                        <button
                          className="project-action project-action-primary"
                          type="button"
                          onClick={() => openProjectModal(project)}
                          aria-haspopup="dialog"
                        >
                          View Project
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        ) : (
          <div className="projects-placeholder">
            <button
              className="button button-primary"
              type="button"
              onClick={onViewProjects}
              aria-controls="projects"
              aria-expanded="false"
            >
              View Projects <span aria-hidden="true">↗</span>
            </button>
          </div>
        )}
      </div>

      {selectedProject && (
        <div
          className="project-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProjectModal()
          }}
        >
          <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
            <header className="project-modal-header">
              <span className="project-tag">{selectedProject.category}</span>
              <button
                ref={modalCloseButton}
                className="project-modal-close"
                type="button"
                onClick={closeProjectModal}
                aria-label="Close project details"
              >
                ×
              </button>
            </header>
            {selectedProject.imageUrl && (
              <img className="project-modal-image" src={getImageSource(selectedProject.imageUrl)} alt={`${selectedProject.title} preview`} />
            )}
            <h2 id="project-modal-title">{selectedProject.title}</h2>
            <p className="project-modal-description">{selectedProject.description}</p>
            <section className="project-modal-section">
              <h3>Key features</h3>
              <ul>
                {selectedProject.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            </section>
            <section className="project-modal-section">
              <h3>Tech stack</h3>
              <ul className="technology-list">
                {selectedProject.technologies.map((technology) => <li key={technology}>{technology}</li>)}
              </ul>
            </section>
            <section className="project-modal-section">
              <h3>Output / architecture</h3>
              <p>{selectedProject.outputSummary}</p>
            </section>
          </section>
        </div>
      )}
    </section>
  )
}
