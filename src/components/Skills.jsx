import { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const skillGroups = [
  {
    icon: '</>',
    title: 'Web Development',
    skills: ['HTML', 'CSS', 'JavaScript', 'PHP', 'React', 'PostgreSQL'],
  },
  {
    icon: 'ML',
    title: 'Machine Learning',
    skills: ['Python', 'Data Analysis', 'Predictive Modeling'],
  },
  {
    icon: '◈',
    title: 'Computer Graphics',
    skills: ['OpenGL', '3D Modeling', 'Visualization'],
  },
  {
    icon: '✳',
    title: 'Beyond the Code',
    skills: ['Problem Solving', 'Team Collaboration', 'Project Management'],
  },
]

export default function Skills() {
  const [savedSkills, setSavedSkills] = useState(API_ENABLED ? [] : null)
  const [loadStatus, setLoadStatus] = useState(API_ENABLED ? 'loading' : 'ready')

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    const fetchSkills = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/skills`)
        if (!response.ok) throw new Error('Unable to load saved skills')
        const data = await response.json()
        if (!Array.isArray(data.skills)) throw new Error('Invalid skills response')
        if (active) {
          setSavedSkills(data.skills)
          setLoadStatus('ready')
        }
      } catch (error) {
        console.error('Unable to load saved skills.', error)
        if (active) setLoadStatus('error')
      }
    }

    fetchSkills()
    const refreshInterval = setInterval(fetchSkills, 30 * 1000)
    return () => {
      active = false
      clearInterval(refreshInterval)
    }
  }, [])

  const skills = savedSkills ?? skillGroups.flatMap((group) =>
    group.skills.map((name) => ({ name, category: group.title })),
  )
  const groupedSkills = new Map()
  skills.forEach((skill) => {
    if (!groupedSkills.has(skill.category)) groupedSkills.set(skill.category, [])
    groupedSkills.get(skill.category).push(skill.name)
  })

  return (
    <section id="skills" className="section section-muted">
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">What I work with</p>
          <h2>Skills &amp; Technologies</h2>
          <p>A growing toolkit for turning ideas into useful, thoughtful experiences.</p>
        </div>
        {loadStatus === 'loading' && <p role="status">Loading skills…</p>}
        {loadStatus === 'error' && <p role="alert">Skills could not be loaded. Please try again later.</p>}
        {loadStatus === 'ready' && skills.length === 0 && <p>No public skills have been added yet.</p>}
        <div className="skills-list">
          {loadStatus === 'ready' && Array.from(groupedSkills.entries()).map(([title, items], index) => (
            <article className="skill-category" key={title}>
              <span className="skill-icon" aria-hidden="true">{skillGroups.find((group) => group.title === title)?.icon || '✦'}</span>
              <span className="skill-number">0{index + 1}</span>
              <h3>{title}</h3>
              <ul>
                {items.map((skill) => <li key={skill}>{skill}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
