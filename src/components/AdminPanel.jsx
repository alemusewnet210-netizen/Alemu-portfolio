import { useEffect, useRef, useState } from 'react'
import './AdminPanel.css'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const emptyProject = {
  title: '',
  category: 'Web App',
  description: '',
  technologies: '',
  features: '',
  outputSummary: '',
  repoUrl: '',
  liveUrl: '',
  imageUrl: '',
  isPublic: true,
}
const emptySkill = { name: '', category: 'Web Development', isPublic: true }
const emptyEducation = {
  degree: '',
  institution: '',
  status: '',
  description: '',
  period: '',
  displayOrder: 0,
}
const emptyCertificate = {
  title: '',
  issuer: '',
  issuedOn: '',
  description: '',
  imageUrl: '',
  credentialUrl: '',
  isPublic: true,
}
const emptyMedia = { title: '', altText: '', isPublic: false }

const getImageSource = (value) => (
  typeof value === 'string' && value.startsWith('/api/')
    ? `${API_BASE}${value}`
    : value
)

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
  })
  const text = await response.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      throw new Error(response.ok
        ? 'The server returned an invalid response.'
        : 'The server is unavailable. Please try again.')
    }
  }
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.')
  return data
}

function ImagePreview({ previewUrl, imageUrl, alt }) {
  const source = previewUrl || getImageSource(imageUrl)
  return source ? (
    <img className="admin-image-preview" src={source} alt={alt} />
  ) : null
}

export default function AdminPanel() {
  const [checkingSession, setCheckingSession] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [notice, setNotice] = useState('')
  const [pageError, setPageError] = useState('')
  const [education, setEducation] = useState([])
  const [certificates, setCertificates] = useState([])
  const [media, setMedia] = useState([])
  const [profileImageUrl, setProfileImageUrl] = useState('')
  const [projectForm, setProjectForm] = useState(emptyProject)
  const [skillForm, setSkillForm] = useState(emptySkill)
  const [educationForm, setEducationForm] = useState(emptyEducation)
  const [editingEducationId, setEditingEducationId] = useState(null)
  const [certificateForm, setCertificateForm] = useState(emptyCertificate)
  const [certificateFile, setCertificateFile] = useState(null)
  const [projectImageFile, setProjectImageFile] = useState(null)
  const [projectImagePreview, setProjectImagePreview] = useState('')
  const [certificateImageFile, setCertificateImageFile] = useState(null)
  const [certificateImagePreview, setCertificateImagePreview] = useState('')
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaPreview, setMediaPreview] = useState('')
  const [mediaForm, setMediaForm] = useState(emptyMedia)
  const [editingMediaId, setEditingMediaId] = useState(null)
  const [saving, setSaving] = useState(false)
  const projectImageInput = useRef(null)
  const certificateImageInput = useRef(null)
  const mediaImageInput = useRef(null)
  const previewUrls = useRef(new Set())

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current.clear()
  }, [])

  const selectImage = (event, setFile, setPreview, currentPreview) => {
    const file = event.target.files?.[0] || null
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview)
      previewUrls.current.delete(currentPreview)
    }
    const preview = file ? URL.createObjectURL(file) : ''
    if (preview) previewUrls.current.add(preview)
    setFile(file)
    setPreview(preview)
  }

  const clearImage = (setFile, setPreview, currentPreview) => {
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview)
      previewUrls.current.delete(currentPreview)
    }
    setFile(null)
    setPreview('')
  }

  const uploadImage = async (file, details = {}) => {
    const body = new FormData()
    body.append('file', file)
    Object.entries(details).forEach(([key, value]) => body.append(key, String(value)))
    const result = await apiRequest('/api/admin/media', { method: 'POST', body })
    return result.imageUrl
  }

  const loadContent = async () => {
    setPageError('')
    try {
      const [educationData, certificateData, mediaData, settingsData] = await Promise.all([
        apiRequest('/api/admin/education'),
        apiRequest('/api/admin/certificates'),
        apiRequest('/api/admin/media'),
        apiRequest('/api/admin/settings'),
      ])
      setEducation(educationData.education)
      setCertificates(certificateData.certificates)
      setMedia(mediaData.media)
      setProfileImageUrl(settingsData.profileImageUrl)
    } catch (error) {
      setPageError(error.message)
      throw error
    }
  }

  useEffect(() => {
    let active = true
    apiRequest('/api/admin/session')
      .then(async (data) => {
        if (!active) return
        setAuthenticated(data.authenticated)
        if (data.authenticated) await loadContent()
      })
      .catch((error) => {
        if (active) setLoginError(error.message)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    setLoginError('')
    setPageError('')
    setNotice('')
    setSaving(true)
    try {
      await apiRequest('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      setAuthenticated(true)
      setPassword('')
      await loadContent()
    } catch (error) {
      setLoginError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' })
      setAuthenticated(false)
      setEducation([])
      setCertificates([])
      setMedia([])
      setProfileImageUrl('')
      setNotice('You have signed out.')
    } catch (error) {
      setPageError(error.message)
    }
  }

  const handleProjectSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setPageError('')
    setNotice('')
    try {
      let imageUrl = projectForm.imageUrl.trim()
      if (projectImageFile) {
        imageUrl = await uploadImage(projectImageFile, {
          title: `${projectForm.title.trim()} preview`,
          altText: `${projectForm.title.trim()} project preview`,
          isPublic: false,
        })
      }
      const body = {
        ...projectForm,
        imageUrl,
        technologies: projectForm.technologies.split(',').map((item) => item.trim()).filter(Boolean),
        features: projectForm.features.split('\n').map((item) => item.trim()).filter(Boolean),
      }
      await apiRequest('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      setProjectForm(emptyProject)
      clearImage(setProjectImageFile, setProjectImagePreview, projectImagePreview)
      if (projectImageInput.current) projectImageInput.current.value = ''
      setNotice('Project added.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleSkillSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setPageError('')
    setNotice('')
    try {
      await apiRequest('/api/admin/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(skillForm),
      })
      setSkillForm(emptySkill)
      setNotice('Skill added.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleEducationSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setPageError('')
    setNotice('')
    try {
      await apiRequest(editingEducationId
        ? `/api/admin/education/${editingEducationId}`
        : '/api/admin/education', {
        method: editingEducationId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...educationForm,
          displayOrder: Number(educationForm.displayOrder),
        }),
      })
      setEducationForm(emptyEducation)
      setEditingEducationId(null)
      setNotice(editingEducationId ? 'Education updated.' : 'Education added.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const editEducation = (record) => {
    setEducationForm({
      degree: record.degree,
      institution: record.institution || '',
      status: record.status || '',
      description: record.description || '',
      period: record.period || '',
      displayOrder: record.displayOrder ?? 0,
    })
    setEditingEducationId(record.id)
  }

  const cancelEducationEdit = () => {
    setEducationForm(emptyEducation)
    setEditingEducationId(null)
  }

  const handleCertificateSubmit = async (event) => {
    event.preventDefault()
    if (!certificateFile && !certificateImageFile && !certificateForm.imageUrl && !certificateForm.credentialUrl) {
      setPageError('Upload a certificate file or image, or add a credential URL.')
      return
    }

    setSaving(true)
    setPageError('')
    setNotice('')
    try {
      const body = new FormData()
      Object.entries(certificateForm).forEach(([key, value]) => body.append(key, String(value)))
      if (certificateImageFile) {
        const imageUrl = await uploadImage(certificateImageFile, {
          title: `${certificateForm.title.trim()} image`,
          altText: `${certificateForm.title.trim()} certificate`,
          isPublic: false,
        })
        body.set('imageUrl', imageUrl)
      }
      if (certificateFile) body.append('file', certificateFile)
      await apiRequest('/api/admin/certificates', { method: 'POST', body })
      setCertificateForm(emptyCertificate)
      setCertificateFile(null)
      clearImage(setCertificateImageFile, setCertificateImagePreview, certificateImagePreview)
      if (certificateImageInput.current) certificateImageInput.current.value = ''
      event.target.reset()
      setNotice(certificateForm.isPublic ? 'Certificate uploaded and published.' : 'Certificate uploaded privately.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleMediaSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setPageError('')
    setNotice('')
    try {
      if (editingMediaId) {
        await apiRequest(`/api/admin/media/${editingMediaId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(mediaForm),
        })
        setNotice('Image details updated.')
      } else {
        if (!mediaFile) {
          setPageError('Choose a JPEG, PNG, or WebP image to upload.')
          return
        }
        await uploadImage(mediaFile, mediaForm)
        setNotice('Image uploaded to Neon.')
      }
      setMediaForm(emptyMedia)
      clearImage(setMediaFile, setMediaPreview, mediaPreview)
      setEditingMediaId(null)
      if (mediaImageInput.current) mediaImageInput.current.value = ''
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const editMedia = (image) => {
    setMediaForm({ title: image.title, altText: image.altText || '', isPublic: image.isPublic })
    setEditingMediaId(image.id)
    clearImage(setMediaFile, setMediaPreview, mediaPreview)
    if (mediaImageInput.current) mediaImageInput.current.value = ''
  }

  const cancelMediaEdit = () => {
    setMediaForm(emptyMedia)
    setEditingMediaId(null)
    clearImage(setMediaFile, setMediaPreview, mediaPreview)
    if (mediaImageInput.current) mediaImageInput.current.value = ''
  }

  const deleteMedia = async (image) => {
    if (!window.confirm(`Delete "${image.title}"? Any project or certificate using it will lose its image.`)) return
    setPageError('')
    try {
      await apiRequest(`/api/admin/media/${image.id}`, { method: 'DELETE' })
      setNotice('Image deleted.')
      if (editingMediaId === image.id) cancelMediaEdit()
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    }
  }

  const saveProfileImage = async (imageUrl) => {
    setPageError('')
    try {
      const data = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileImageUrl: imageUrl }),
      })
      setProfileImageUrl(data.profileImageUrl)
      setNotice(imageUrl ? 'Profile photo updated.' : 'The default profile photo is restored.')
    } catch (error) {
      setPageError(error.message)
    }
  }

  const deleteCertificate = async (certificate) => {
    if (!window.confirm(`Delete "${certificate.title}" and its stored file?`)) return
    setPageError('')
    try {
      await apiRequest(`/api/admin/certificates/${certificate.id}`, { method: 'DELETE' })
      setNotice('Certificate deleted.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    }
  }

  const toggleCertificateVisibility = async (certificate) => {
    setPageError('')
    try {
      await apiRequest(`/api/admin/certificates/${certificate.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: certificate.title,
          issuer: certificate.issuer,
          issuedOn: certificate.issuedOn,
          description: certificate.description,
          imageUrl: certificate.imageUrl,
          credentialUrl: certificate.credentialUrl,
          isPublic: !certificate.isPublic,
        }),
      })
      setNotice(certificate.isPublic ? 'Certificate is now private.' : 'Certificate is now public.')
      await loadContent()
    } catch (error) {
      setPageError(error.message)
    }
  }

  return (
    <div className="portfolio admin-portfolio">
      {authenticated && (
        <header className="site-header">
          <div className="header-inner">
            <a className="brand" href="/">
              <img className="admin-brand-logo" src="/logo.png" alt="" />
              <span>Alexa As Admin</span>
            </a>
            <button type="button" className="admin-logout" onClick={handleLogout}>Sign out</button>
          </div>
        </header>
      )}

      <main className={`page-container admin-main${!checkingSession && !authenticated ? ' admin-main-login' : ''}`}>
        {checkingSession ? (
          <p role="status">Checking admin session…</p>
        ) : !authenticated ? (
          <section className="admin-login-card">
            <div className="admin-login-card-header">
              <div className="admin-login-brand">
                <img className="admin-brand-logo" src="/logo.png" alt="" />
                <span>Alexa As Admin</span>
              </div>
              <a className="admin-back-link" href="/#home">Back</a>
            </div>
            <p className="eyebrow">Private access</p>
            <h1>Portfolio admin</h1>
            <p>Sign in to manage projects, skills, certificates, and media.</p>
            <form className="admin-form" onSubmit={handleLogin}>
              <label>
                Admin password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              <button className="button button-primary" type="submit" disabled={saving}>
                {saving ? 'Signing in…' : 'Sign in'}
              </button>
              {loginError && <p className="admin-error" role="alert">{loginError}</p>}
            </form>
          </section>
        ) : (
          <>
            <div className="admin-heading">
              <div>
                <p className="eyebrow">Content management</p>
                <h1>Manage your portfolio</h1>
                <p>Changes are saved to Neon. Public projects, skills, education, certificates, and images appear on your portfolio.</p>
              </div>
              <a className="button button-secondary" href="/">View portfolio</a>
            </div>

            {notice && <p className="admin-notice" role="status">{notice}</p>}
            {pageError && <p className="admin-error" role="alert">{pageError}</p>}

            <section className="admin-section">
              <div className="admin-section-heading">
                <div><p className="eyebrow">Portfolio content</p><h2>Projects</h2></div>
              </div>
              <form className="admin-form admin-grid-form" onSubmit={handleProjectSubmit}>
                <label>Project title<input value={projectForm.title} onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })} required maxLength="150" /></label>
                <label>Category<input value={projectForm.category} onChange={(event) => setProjectForm({ ...projectForm, category: event.target.value })} required maxLength="80" /></label>
                <label className="admin-full-width">Short public summary<textarea value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} required maxLength="2000" rows="3" /></label>
                <label>Technologies, comma-separated<input value={projectForm.technologies} onChange={(event) => setProjectForm({ ...projectForm, technologies: event.target.value })} placeholder="React, PostgreSQL" required /></label>
                <label className="admin-full-width">Key features, one per line<textarea value={projectForm.features} onChange={(event) => setProjectForm({ ...projectForm, features: event.target.value })} maxLength="2400" rows="4" /></label>
                <label className="admin-full-width">Output or architecture summary<textarea value={projectForm.outputSummary} onChange={(event) => setProjectForm({ ...projectForm, outputSummary: event.target.value })} maxLength="1000" rows="3" /></label>
                <label>Public repository URL<input type="url" value={projectForm.repoUrl} onChange={(event) => setProjectForm({ ...projectForm, repoUrl: event.target.value })} placeholder="https://github.com/..." /></label>
                <label>Verified live demo URL<input type="url" value={projectForm.liveUrl} onChange={(event) => setProjectForm({ ...projectForm, liveUrl: event.target.value })} placeholder="https://..." /></label>
                <label>Image URL<input type="text" value={projectForm.imageUrl} onChange={(event) => setProjectForm({ ...projectForm, imageUrl: event.target.value })} placeholder="https://... or /api/media/123" /></label>
                <label>Or upload a project image<input ref={projectImageInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event, setProjectImageFile, setProjectImagePreview, projectImagePreview)} /></label>
                <ImagePreview previewUrl={projectImagePreview} imageUrl={projectForm.imageUrl} alt="Project image preview" />
                <div className="admin-form-actions">
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add project'}</button>
                </div>
              </form>
            </section>

            <section className="admin-section">
              <div className="admin-section-heading">
                <div><p className="eyebrow">What you know</p><h2>Skills</h2></div>
              </div>
              <form className="admin-form admin-skill-form" onSubmit={handleSkillSubmit}>
                <label>Skill<input value={skillForm.name} onChange={(event) => setSkillForm({ ...skillForm, name: event.target.value })} required maxLength="100" /></label>
                <label>Category<input value={skillForm.category} onChange={(event) => setSkillForm({ ...skillForm, category: event.target.value })} required maxLength="100" /></label>
                <div className="admin-form-actions">
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add skill'}</button>
                </div>
              </form>
            </section>

            <section className="admin-section">
              <div className="admin-section-heading">
                <div><p className="eyebrow">Learning history</p><h2>Education</h2></div>
                <span>{education.length} saved</span>
              </div>
              <form className="admin-form admin-grid-form" onSubmit={handleEducationSubmit}>
                <label>Degree or qualification<input value={educationForm.degree} onChange={(event) => setEducationForm({ ...educationForm, degree: event.target.value })} required maxLength="180" /></label>
                <label>Institution<input value={educationForm.institution} onChange={(event) => setEducationForm({ ...educationForm, institution: event.target.value })} maxLength="180" /></label>
                <label>Status<input value={educationForm.status} onChange={(event) => setEducationForm({ ...educationForm, status: event.target.value })} maxLength="100" placeholder="In progress" /></label>
                <label>Period<input value={educationForm.period} onChange={(event) => setEducationForm({ ...educationForm, period: event.target.value })} maxLength="100" placeholder="2023–2027" /></label>
                <label>Display order<input type="number" min="0" step="1" value={educationForm.displayOrder} onChange={(event) => setEducationForm({ ...educationForm, displayOrder: event.target.value })} /></label>
                <label className="admin-full-width">Description<textarea value={educationForm.description} onChange={(event) => setEducationForm({ ...educationForm, description: event.target.value })} maxLength="1000" rows="3" /></label>
                <div className="admin-form-actions admin-full-width">
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingEducationId ? 'Update education' : 'Add education'}</button>
                  {editingEducationId && <button className="button button-secondary" type="button" onClick={cancelEducationEdit}>Cancel edit</button>}
                </div>
              </form>
              <div className="admin-record-list">
                {education.map((record) => (
                  <article className="admin-record" key={record.id}>
                    <div>
                      <strong>{record.degree}</strong>
                      <span>{[record.institution, record.period].filter(Boolean).join(' · ') || record.status}</span>
                    </div>
                    <div className="admin-record-actions">
                      <button type="button" onClick={() => editEducation(record)}>Edit</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="admin-section">
              <div className="admin-section-heading">
                <div><p className="eyebrow">Credentials</p><h2>Certificates</h2></div>
                <span>{certificates.length} saved</span>
              </div>
              <p className="admin-helper">PDF, JPG, or PNG up to 3 MB. Public certificates appear on your portfolio; you can keep a certificate private.</p>
              <form className="admin-form admin-grid-form" onSubmit={handleCertificateSubmit}>
                <label>Certificate title<input value={certificateForm.title} onChange={(event) => setCertificateForm({ ...certificateForm, title: event.target.value })} required maxLength="180" /></label>
                <label>Issuer<input value={certificateForm.issuer} onChange={(event) => setCertificateForm({ ...certificateForm, issuer: event.target.value })} maxLength="180" /></label>
                <label>Issued date or year<input value={certificateForm.issuedOn} onChange={(event) => setCertificateForm({ ...certificateForm, issuedOn: event.target.value })} placeholder="2026" maxLength="40" /></label>
                <label>Certificate document (optional)<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setCertificateFile(event.target.files?.[0] || null)} /></label>
                <label>Certificate image URL<input type="text" value={certificateForm.imageUrl} onChange={(event) => setCertificateForm({ ...certificateForm, imageUrl: event.target.value })} placeholder="https://... or /api/media/123" /></label>
                <label>Or upload a certificate image<input ref={certificateImageInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event, setCertificateImageFile, setCertificateImagePreview, certificateImagePreview)} /></label>
                <ImagePreview previewUrl={certificateImagePreview} imageUrl={certificateForm.imageUrl} alt="Certificate image preview" />
                <label>Credential URL<input type="url" value={certificateForm.credentialUrl} onChange={(event) => setCertificateForm({ ...certificateForm, credentialUrl: event.target.value })} placeholder="https://..." /></label>
                <label className="admin-full-width">Short description<textarea value={certificateForm.description} onChange={(event) => setCertificateForm({ ...certificateForm, description: event.target.value })} maxLength="1000" rows="2" /></label>
                <label className="admin-checkbox">
                  <input type="checkbox" checked={certificateForm.isPublic} onChange={(event) => setCertificateForm({ ...certificateForm, isPublic: event.target.checked })} />
                  Show this certificate on the public portfolio
                </label>
                <div className="admin-form-actions">
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Uploading…' : 'Add certificate'}</button>
                </div>
              </form>
              <div className="admin-record-list">
                {certificates.map((certificate) => (
                  <article className="admin-record" key={certificate.id}>
                    <div>
                      <strong>{certificate.title}</strong>
                      <span>{certificate.issuer || 'No issuer'}</span>
                      <span>{certificate.isPublic ? 'Public' : 'Private'}</span>
                      {certificate.fileName && (
                        <a className="admin-file-link" href={`${API_BASE}/api/admin/certificates/${certificate.id}/file`} target="_blank" rel="noreferrer">Open stored file</a>
                      )}
                    </div>
                    <div className="admin-record-actions">
                      <button type="button" onClick={() => toggleCertificateVisibility(certificate)}>
                        {certificate.isPublic ? 'Make private' : 'Publish'}
                      </button>
                      <button type="button" className="admin-delete" onClick={() => deleteCertificate(certificate)}>Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="admin-section">
              <div className="admin-section-heading">
                <div><p className="eyebrow">Image library</p><h2>Media &amp; Gallery</h2></div>
                <span>{media.length} saved</span>
              </div>
              <p className="admin-helper">Images are stored in Neon PostgreSQL. Mark an image public to include it in the gallery; linked public projects and certificates can also display their images.</p>
              <div className="admin-profile-image">
                <div>
                  <strong>Current profile photo</strong>
                  <ImagePreview previewUrl="" imageUrl={profileImageUrl || '/profile1.png'} alt="Current profile photo" />
                </div>
                <button className="button button-secondary" type="button" onClick={() => saveProfileImage(null)}>Use default portrait</button>
              </div>
              <form className="admin-form admin-grid-form" onSubmit={handleMediaSubmit}>
                <label>Image title<input value={mediaForm.title} onChange={(event) => setMediaForm({ ...mediaForm, title: event.target.value })} required maxLength="180" /></label>
                <label>Alt text<input value={mediaForm.altText} onChange={(event) => setMediaForm({ ...mediaForm, altText: event.target.value })} maxLength="300" /></label>
                <label>{editingMediaId ? 'Replace image (upload a new item instead)' : 'Choose image'}<input ref={mediaImageInput} type="file" accept="image/jpeg,image/png,image/webp" required={!editingMediaId} disabled={Boolean(editingMediaId)} onChange={(event) => selectImage(event, setMediaFile, setMediaPreview, mediaPreview)} /></label>
                <label className="admin-checkbox">
                  <input type="checkbox" checked={mediaForm.isPublic} onChange={(event) => setMediaForm({ ...mediaForm, isPublic: event.target.checked })} />
                  Show this image in the public gallery
                </label>
                <ImagePreview
                  previewUrl={mediaPreview}
                  imageUrl={editingMediaId ? media.find((image) => image.id === editingMediaId)?.imageUrl : ''}
                  alt="Gallery image preview"
                />
                <div className="admin-form-actions admin-full-width">
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingMediaId ? 'Update image details' : 'Upload image'}</button>
                  {editingMediaId && <button className="button button-secondary" type="button" onClick={cancelMediaEdit}>Cancel edit</button>}
                </div>
              </form>
              <div className="admin-media-grid">
                {media.map((image) => (
                  <article className="admin-media-card" key={image.id}>
                    <ImagePreview previewUrl="" imageUrl={image.imageUrl} alt={image.altText || image.title} />
                    <div className="admin-media-card-content">
                      <strong>{image.title}</strong>
                      <span>{image.mimeType}</span>
                      <div className="admin-record-actions">
                        <button type="button" onClick={() => editMedia(image)}>Edit</button>
                        <button type="button" disabled={profileImageUrl === image.imageUrl} onClick={() => saveProfileImage(image.imageUrl)}>
                          {profileImageUrl === image.imageUrl ? 'Profile photo' : 'Use as profile'}
                        </button>
                        <button type="button" className="admin-delete" onClick={() => deleteMedia(image)}>Delete</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
