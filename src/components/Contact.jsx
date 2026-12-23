export default function Contact({
  contactName,
  contactEmail,
  contactMessage,
  setContactName,
  setContactEmail,
  setContactMessage,
  contactResponse,
  contactStatus,
  handleContactSubmit,
}) {
  const isSending = contactStatus === 'sending'

  return (
    <section id="contact" className="section contact-section">
      <div className="page-container">
        <div className="contact-layout">
          <div className="contact-copy">
            <div className="section-heading">
              <p className="eyebrow">CONTACT</p>
              <h2>Let&apos;s discuss your next project.</h2>
              <p>I build reliable, user-focused web applications. Get in touch to discuss a project, collaboration, or professional opportunity.</p>
            </div>
            <aside className="contact-info">
              <h3>Contact details</h3>
              <p>For project inquiries or professional opportunities, contact me directly or send a message using the form. I&apos;ll get back to you as soon as I can.</p>
              <a className="contact-detail" href="mailto:alemusewnet210@gmail.com">
                <span className="contact-icon" aria-hidden="true">@</span>
                <span><small>Email</small>alemusewnet210@gmail.com</span>
              </a>
              <a className="contact-detail" href="tel:+251932261668">
                <span className="contact-icon" aria-hidden="true">↗</span>
                <span><small>Phone</small>+251 932 261 668</span>
              </a>
              <a className="contact-detail" href="https://www.linkedin.com/in/alemu-sewnet" target="_blank" rel="noreferrer">
                <span className="contact-icon contact-icon-linkedin" aria-hidden="true">in</span>
                <span><small>LinkedIn</small>linkedin.com/in/alemu-sewnet</span>
              </a>
            </aside>
          </div>
          <form className="contact-form" onSubmit={handleContactSubmit}>
            <label>
              <span>Full name</span>
              <input
                type="text"
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                placeholder="Enter your name"
                autoComplete="name"
                required
              />
            </label>
            <label>
              <span>Email address</span>
              <input
                type="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="jane@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label>
              <span>Project or message details</span>
              <textarea
                value={contactMessage}
                onChange={(event) => setContactMessage(event.target.value)}
                placeholder="Briefly describe your goals, requirements, or opportunity."
                rows="5"
                required
              />
            </label>
            <button type="submit" className="button button-primary submit-btn" disabled={isSending}>
              {isSending ? 'Sending…' : 'Send Inquiry'}
              {!isSending && <span aria-hidden="true">↗</span>}
            </button>
            {contactResponse && (
              <p
                className={`form-response toast-${contactStatus}`}
                role={contactStatus === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {contactResponse}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}
