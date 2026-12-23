import { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const fallbackEducation = [{
  id: 'current-degree',
  degree: 'Bachelor of Science in Computer Science',
  institution: '',
  status: 'Full-Stack Developer',
  description: 'Full-stack developer focused on building practical web applications across frontend, backend, and database technologies, with interests in machine learning and computer graphics.',
  period: 'In progress',
}]

export default function Education() {
  const [education, setEducation] = useState(API_ENABLED ? [] : fallbackEducation)
  const [status, setStatus] = useState(API_ENABLED ? 'loading' : 'ready')

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    fetch(`${API_BASE}/api/education`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load education')
        return response.json()
      })
      .then((data) => {
        if (!Array.isArray(data.education)) throw new Error('Invalid education response')
        if (active) {
          setEducation(data.education)
          setStatus('ready')
        }
      })
      .catch((error) => {
        console.error('Unable to load education.', error)
        if (active) setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section id="education" className="section">
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">Learning in progress</p>
          <h2>Education</h2>
        </div>
        {status === 'loading' && <p className="github-sync-note" role="status">Loading education…</p>}
        {status === 'error' && <p className="github-sync-note" role="alert">Education could not be loaded. Please try again later.</p>}
        {status === 'ready' && education.length === 0 && <p className="github-sync-note">Education details will be added soon.</p>}
        {status === 'ready' && education.map((item) => (
          <article className="education-item" key={item.id}>
            <div className="education-marker" aria-hidden="true">BSc</div>
            <div>
              <p className="education-status">{[item.status, item.period].filter(Boolean).join(' · ')}</p>
              <h3 className="degree-title">{item.degree}</h3>
              {item.institution && <p className="education-institution">{item.institution}</p>}
              {item.description && <p>{item.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
