import { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''
const API_ENABLED = import.meta.env.VITE_API_ENABLED === true

const getImageSource = (value) => (
  typeof value === 'string' && value.startsWith('/api/')
    ? `${API_BASE}${value}`
    : value
)

export default function MediaGallery() {
  const [media, setMedia] = useState([])
  const [loadStatus, setLoadStatus] = useState(API_ENABLED ? 'loading' : 'ready')

  useEffect(() => {
    if (!API_ENABLED) return undefined

    let active = true
    fetch(`${API_BASE}/api/media`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load public images')
        return response.json()
      })
      .then((data) => {
        if (!Array.isArray(data.media)) throw new Error('Invalid media response')
        if (active) {
          setMedia(data.media)
          setLoadStatus('ready')
        }
      })
      .catch((error) => {
        console.error('Unable to load public images.', error)
        if (active) setLoadStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="section section-muted" id="media">
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">Image library</p>
          <h2>Gallery</h2>
        </div>
        {loadStatus === 'loading' && <p role="status">Loading images…</p>}
        {loadStatus === 'error' && <p role="alert">Images could not be loaded. Please try again later.</p>}
        {loadStatus === 'ready' && media.length === 0 && <p>No public images have been added yet.</p>}
        {loadStatus === 'ready' && media.length > 0 && (
          <div className="media-gallery">
            {media.map((image) => (
              <figure className="media-gallery-item" key={image.id}>
                <img src={getImageSource(image.imageUrl)} alt={image.altText || image.title} loading="lazy" />
                <figcaption>{image.title}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
