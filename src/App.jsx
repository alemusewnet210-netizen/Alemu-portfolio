import { useEffect, useState } from 'react'
import './App.css'
import NavBar from './components/NavBar'
import About from './components/About'
import AboutPage from './components/AboutPage'
import Projects from './components/Projects'
import Contact from './components/Contact'
import AdminPanel from './components/AdminPanel'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true
const getPageFromHash = () => {
  switch (window.location.hash) {
    case '':
      return window.location.pathname.replace(/\/$/, '') === '/about' ? 'about' : 'home'
    case '#home':
      return 'home'
    case '#about':
      return 'about'
    case '#projects':
      return 'projects'
    case '#contact':
      return 'contact'
    default:
      return 'about'
  }
}

function App() {
  const [isAdminPage, setIsAdminPage] = useState(() => (
    window.location.pathname.replace(/\/$/, '') === '/admin' || window.location.hash === '#admin'
  ))

  useEffect(() => {
    const updateAdminRoute = () => setIsAdminPage(
      window.location.pathname.replace(/\/$/, '') === '/admin' || window.location.hash === '#admin',
    )
    window.addEventListener('hashchange', updateAdminRoute)
    window.addEventListener('popstate', updateAdminRoute)
    return () => {
      window.removeEventListener('hashchange', updateAdminRoute)
      window.removeEventListener('popstate', updateAdminRoute)
    }
  }, [])

  return isAdminPage ? <AdminPanel /> : <PortfolioPage />
}

function ContactCallToAction({ onClick }) {
  return (
    <section className="home-cta">
      <div className="page-container">
        <h2>Ready to Work Together?</h2>
        <p>I&apos;m always open to discussing new projects and opportunities.</p>
        <button className="button button-primary" type="button" onClick={onClick}>
          Get In Touch
        </button>
      </div>
    </section>
  )
}

function PortfolioPage() {
  const [page, setPage] = useState(getPageFromHash)
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMessage, setContactMessage] = useState('')
  const [contactResponse, setContactResponse] = useState('')
  const [contactStatus, setContactStatus] = useState('idle')
  const [likes, setLikes] = useState(0)
  const [likeStatus, setLikeStatus] = useState(API_ENABLED ? 'loading' : 'disabled')
  const [projectsVisible, setProjectsVisible] = useState(true)

  const showProjects = () => setProjectsVisible(true)
  const showContactPage = () => {
    window.location.hash = '#contact'
  }

  useEffect(() => {
    const updatePage = () => setPage(getPageFromHash())
    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

  useEffect(() => {
    if (!window.location.hash) return
    const targetId = window.location.hash.slice(1)
    window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    })
  }, [page])

  useEffect(() => {
    if (!API_ENABLED) return undefined

    const fetchLikes = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/likes`)
        if (!response.ok) throw new Error('Unable to load likes')
        const data = await response.json()
        if (!Number.isSafeInteger(data.count) || data.count < 0) {
          throw new Error('Invalid likes response')
        }
        setLikes(data.count)
        setLikeStatus('ready')
      } catch {
        setLikeStatus('error')
      }
    }

    fetchLikes()
  }, [])

  const handleContactSubmit = async (event) => {
    event.preventDefault()

    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      setContactStatus('error')
      setContactResponse('Please complete all contact fields before sending.')
      return
    }

    if (!API_ENABLED) {
      setContactStatus('error')
      setContactResponse('Please email me directly at alemusewnet210@gmail.com.')
      return
    }

    setContactStatus('sending')
    setContactResponse('')

    try {
      const response = await fetch(`${API_BASE}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          message: contactMessage.trim(),
        }),
      })
      let data
      try {
        data = await response.json()
      } catch {
        throw new Error('The contact service returned an invalid response. Please email me directly.')
      }

      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Unable to deliver your message.')
      }

      setContactStatus('success')
      setContactResponse(data.message)
      setContactName('')
      setContactEmail('')
      setContactMessage('')
    } catch (error) {
      setContactStatus('error')
      setContactResponse(error.message || 'Unable to deliver your message. Please try again.')
    }
  }

  const handleLike = async () => {
    if (likeStatus !== 'ready') return

    setLikeStatus('updating')
    try {
      const response = await fetch(`${API_BASE}/api/likes`, { method: 'POST' })
      if (!response.ok) throw new Error('Unable to update likes')
      const data = await response.json()
      if (!Number.isSafeInteger(data.count) || data.count < 0) {
        throw new Error('Invalid likes response')
      }
      setLikes(data.count)
      setLikeStatus('ready')
    } catch {
      setLikeStatus('error')
    }
  }

  return (
    <div className="portfolio">
      <header className="site-header">
        <div className="header-inner">
          <NavBar onViewProjects={showProjects} />
        </div>
      </header>

      <main>
        {page === 'home' && (
          <>
            <About id="home" onViewProjects={showProjects} />
            <ContactCallToAction onClick={showContactPage} />
          </>
        )}
        {page === 'about' && (
          <AboutPage />
        )}
        {page === 'projects' && (
          <Projects visible={projectsVisible} onViewProjects={showProjects} />
        )}
        {page === 'contact' && (
          <>
            <Contact
              contactName={contactName}
              contactEmail={contactEmail}
              contactMessage={contactMessage}
              setContactName={setContactName}
              setContactEmail={setContactEmail}
              setContactMessage={setContactMessage}
              contactResponse={contactResponse}
              contactStatus={contactStatus}
              handleContactSubmit={handleContactSubmit}
            />
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-content page-container">
          <div className="footer-column">
            <a className="brand footer-brand" href="#home">
              <img src="/logo.png" alt="" className="footer-logo" />
              <span>Alemu Sewnet</span>
            </a>
            <h2>Contact</h2>
            <a href="tel:+251932261668">+251 932 261 668</a>
            <a href="mailto:alemusewnet210@gmail.com">alemusewnet210@gmail.com</a>
            <span>Ethiopia</span>
          </div>
          <div className="footer-column">
            <h2>Quick Links</h2>
            <a href="#home">Home</a>
            <a href="#about">About Me</a>
            <a href="#projects" onClick={showProjects}>Projects</a>
            <a href="#contact">Contact</a>
          </div>
          <div className="footer-column">
            <h2>Follow Me</h2>
            <a href="https://github.com/alemusewnet210-netizen" target="_blank" rel="noreferrer">GitHub ↗</a>
            <a href="https://www.linkedin.com/in/alemu-sewnet" target="_blank" rel="noreferrer">LinkedIn ↗</a>
            <button
              type="button"
              onClick={handleLike}
              className="like-btn"
              disabled={likeStatus !== 'ready'}
              aria-label={likeStatus === 'error' ? 'Like this portfolio' : `Like this portfolio, ${likes ?? 'loading'} likes`}
            >
              <span aria-hidden="true">♥</span>
              {likeStatus === 'loading' || likeStatus === 'updating'
                ? 'Loading likes…'
                : likeStatus === 'error'
                  ? 'Like'
                  : `Like · ${likes}`}
            </button>
          </div>
          <p className="copyright">&copy; 2026 Alemu Sewnet. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

export default App
