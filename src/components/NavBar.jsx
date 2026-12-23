import { useState } from 'react'

const links = [
  {
    label: 'Home',
    href: '#home',
    icon: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
  },
  {
    label: 'About Me',
    href: '#about',
    icon: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21c.7-4 3-6 7-6s6.3 2 7 6" /></>,
  },
  {
    label: 'Projects',
    href: '#projects',
    icon: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M3 9h18" /></>,
  },
  {
    label: 'Contact',
    href: '#contact',
    icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  },
  {
    label: 'Login',
    href: '/#admin',
    icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.8-4.6 3.5-7 8-7s7.2 2.4 8 7" /></>,
  },
]

export default function NavBar({ onViewProjects }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="main-nav" aria-label="Main navigation">
      <a className="nav-brand" href="#home">
        <img src="/logo.png" alt="Alemu Sewnet Logo" className="nav-logo" />
      </a>
      <button
        className="menu-toggle"
        type="button"
        aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span />
        <span />
        <span />
      </button>
      <div className={`nav-links${menuOpen ? ' nav-links-open' : ''}`}>
        {links.map(({ label, href, icon }, index) => (
          <a
            className={index === 0 ? 'nav-link-home' : ''}
            key={label}
            href={href}
            onClick={() => {
              setMenuOpen(false)
              if (label === 'Projects') onViewProjects()
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {icon}
            </svg>
            <span>{label}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}
