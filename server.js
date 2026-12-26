import 'dotenv/config'
import { Buffer } from 'node:buffer'
import { createHmac, timingSafeEqual } from 'node:crypto'
import cors from 'cors'
import express from 'express'
import multer from 'multer'
import nodemailer from 'nodemailer'
import process from 'node:process'
import { Pool } from 'pg'

const port = process.env.PORT || 5001
const databaseUrl = process.env.DATABASE_URL?.replace(
  /([?&])sslmode=(?:prefer|require|verify-ca)(?=&|$)/i,
  '$1sslmode=verify-full',
)
const githubUsername = process.env.GITHUB_USERNAME || 'alemusewnet210-netizen'
const adminPassword = process.env.ADMIN_PASSWORD
const adminSessionSecret = process.env.ADMIN_SESSION_SECRET
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
const normalizeOrigin = (value, defaultProtocol = '') => {
  if (typeof value !== 'string' || !value) return null
  try {
    const url = new URL(value.includes('://') ? value : `${defaultProtocol}//${value}`)
    return ['http:', 'https:'].includes(url.protocol) ? url.origin : null
  } catch {
    return null
  }
}
const allowedFrontendOrigins = new Set([
  normalizeOrigin(frontendOrigin),
  normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL, 'https:'),
  normalizeOrigin(process.env.VERCEL_URL, 'https:'),
].filter(Boolean))
const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com'
const smtpPort = Number(process.env.SMTP_PORT || 465)
const smtpUser = process.env.SMTP_USER?.trim()
const smtpPassword = process.env.SMTP_PASS?.replace(/\s/g, '')
const contactRecipient = process.env.CONTACT_EMAIL || 'alemusewnet210@gmail.com'
const contactMailer = smtpUser && smtpPassword && Number.isInteger(smtpPort) && smtpPort > 0 && smtpPort <= 65535
  ? nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpPort !== 465,
    auth: { user: smtpUser, pass: smtpPassword },
  })
  : null
const sessionCookieName = 'portfolio_admin'
const sessionLifetimeSeconds = 8 * 60 * 60
const githubProjectsCacheDuration = 5 * 60 * 1000
const certificateMaxFileSize = 3 * 1024 * 1024
const imageMaxFileSize = 3 * 1024 * 1024
const acceptedCertificateTypes = new Set(['application/pdf', 'image/jpeg', 'image/png'])
const acceptedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
let githubProjectsCache
let githubProjectsFetchedAt = 0
const loginFailures = new Map()
const contactSubmissions = new Map()

if (!contactMailer) {
  console.warn('Contact email is not configured. Set SMTP_USER and SMTP_PASS to enable contact submissions.')
}

const initialProjects = [
  {
    title: 'Hotel Management System',
    category: 'Web App',
    description: 'A web application for organizing hotel rooms, guest records, reservations, and billing.',
    technologies: ['HTML', 'CSS', 'JavaScript', 'PHP'],
    features: ['Manage room availability and bookings', 'Maintain guest records', 'Track billing information'],
    outputSummary: 'A hotel operations workflow connecting room status, guest reservations, and billing records.',
    repoUrl: null,
    liveUrl: null,
  },
  {
    title: 'Loan Default Prediction',
    category: 'Machine Learning',
    description: 'A machine-learning project that analyzes loan data to estimate default risk and summarize model results.',
    technologies: ['Python', 'Scikit-learn', 'Data Analysis'],
    features: ['Prepare loan data for analysis', 'Train a default-risk classifier', 'Review predictions and model evaluation'],
    outputSummary: 'Loan records are analyzed to produce a default-risk prediction and model evaluation summary.',
    repoUrl: null,
    liveUrl: null,
  },
  {
    title: 'Student Cafeteria Simulation',
    category: 'Graphics',
    description: 'A C/C++ and OpenGL graphics project that models a student cafeteria as an interactive visual scene.',
    technologies: ['OpenGL', 'C/C++'],
    features: ['Render a cafeteria environment', 'Represent furniture and seating in the scene', 'Explore the layout through interactive viewing'],
    outputSummary: 'A rendered cafeteria scene demonstrates the environment layout and its modeled objects.',
    repoUrl: null,
    liveUrl: null,
  },
  {
    title: 'Dormitory Management System',
    category: 'React',
    description: 'A web application for organizing dormitory room assignments, resident information, and maintenance requests.',
    technologies: ['React', 'JavaScript', 'HTML', 'CSS'],
    features: ['Track resident records', 'Organize room assignments', 'Record maintenance requests', 'Review room occupancy'],
    outputSummary: 'A dormitory administration view brings together residents, room assignments, and maintenance records.',
    repoUrl: null,
    liveUrl: null,
  },
  {
    title: 'MAU Student Department Placement System',
    category: 'Academic System',
    description: 'An academic placement system for organizing student information and tracking department assignments.',
    technologies: ['Web Application', 'Student Records', 'Department Placement'],
    features: ['Organize student records', 'Track department assignment status', 'Review placement outcomes'],
    outputSummary: 'Student records are associated with department assignments for a clear placement overview.',
    repoUrl: null,
    liveUrl: null,
  },
  {
    title: 'Registration and Login Form',
    category: 'Web App',
    description: 'A responsive React authentication experience backed by Firebase Authentication and Cloud Firestore.',
    technologies: ['React', 'JavaScript', 'Firebase Authentication', 'Cloud Firestore', 'HTML', 'CSS'],
    features: ['Register and sign in with email and password', 'Verify email and request password resets', 'Validate usernames and passwords', 'Store profiles and username reservations in Firestore'],
    outputSummary: 'React interface → Firebase Authentication → Firestore profile and username reservation records.',
    repoUrl: 'https://github.com/alemusewnet210-netizen/CS-registration-and-login-form',
    liveUrl: null,
  },
  {
    title: 'MiniC Compiler Design',
    category: 'Compiler Design',
    description: 'A compact compiler-design project demonstrating how source code for a small language can be analyzed.',
    technologies: ['C', 'Compiler Design', 'Lexical Analysis', 'Syntax Parsing'],
    features: ['Process source text through compiler stages', 'Analyze tokens and syntax', 'Report source-level diagnostics'],
    outputSummary: 'MiniC source is examined through lexical and syntax analysis, with diagnostics describing the result.',
    repoUrl: null,
    liveUrl: null,
  },
]

const initialSkills = [
  ['HTML', 'Web Development'],
  ['CSS', 'Web Development'],
  ['JavaScript', 'Web Development'],
  ['PHP', 'Web Development'],
  ['React', 'Web Development'],
  ['PostgreSQL', 'Web Development'],
  ['Python', 'Machine Learning'],
  ['Data Analysis', 'Machine Learning'],
  ['Predictive Modeling', 'Machine Learning'],
  ['OpenGL', 'Computer Graphics'],
  ['3D Modeling', 'Computer Graphics'],
  ['Visualization', 'Computer Graphics'],
  ['Problem Solving', 'Beyond the Code'],
  ['Team Collaboration', 'Beyond the Code'],
  ['Project Management', 'Beyond the Code'],
]

if (!databaseUrl) {
  console.error('DATABASE_URL is required. Add your rotated Neon connection string to .env.')
  process.exit(1)
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: true },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
})
pool.on('error', (error) => {
  console.error('A Neon/PostgreSQL idle connection failed:', error.message)
})
const app = express()
const isAllowedFrontendOrigin = (origin) => {
  const normalizedOrigin = normalizeOrigin(origin)
  if (normalizedOrigin && allowedFrontendOrigins.has(normalizedOrigin)) return true
  if (process.env.NODE_ENV === 'production' || typeof origin !== 'string') return false
  try {
    const url = new URL(origin)
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  } catch {
    return false
  }
}
const certificateUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: certificateMaxFileSize, files: 1 },
  fileFilter(req, file, callback) {
    if (!acceptedCertificateTypes.has(file.mimetype)) {
      callback(new Error('Certificates must be PDF, JPEG, or PNG files.'))
      return
    }
    callback(null, true)
  },
})
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: imageMaxFileSize, files: 1 },
  fileFilter(req, file, callback) {
    if (!acceptedImageTypes.has(file.mimetype)) {
      callback(new Error('Images must be JPEG, PNG, or WebP files.'))
      return
    }
    callback(null, true)
  },
})

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || isAllowedFrontendOrigin(origin))
  },
  credentials: true,
}))
app.use(express.json({ limit: '100kb' }))

const initializeDatabase = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_likes (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      count BIGINT NOT NULL DEFAULT 0 CHECK (count >= 0)
    )
  `)
  await pool.query('INSERT INTO site_likes (id, count) VALUES (1, 0) ON CONFLICT (id) DO NOTHING')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_stats (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      likes_count BIGINT NOT NULL DEFAULT 0 CHECK (likes_count >= 0)
    )
  `)
  await pool.query(`
    INSERT INTO portfolio_stats (id, likes_count)
    SELECT 1, count FROM site_likes WHERE id = 1
    ON CONFLICT (id) DO NOTHING
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS education (
      id BIGSERIAL PRIMARY KEY,
      degree TEXT NOT NULL,
      institution TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      period TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0
    )
  `)
  await pool.query(`
    INSERT INTO education (degree, status, description, period, display_order)
    SELECT
      'Bachelor of Science in Computer Science',
      'Full-Stack Developer',
      'Full-stack developer focused on building practical web applications across frontend, backend, and database technologies, with interests in machine learning and computer graphics.',
      'In progress',
      0
    WHERE NOT EXISTS (SELECT 1 FROM education)
  `)
  await pool.query(`
    UPDATE education
    SET
      status = 'Full-Stack Developer',
      description = CASE
        WHEN description = 'Currently studying computer science, with interests in software development, machine learning, and computer graphics.'
          THEN 'Full-stack developer focused on building practical web applications across frontend, backend, and database technologies, with interests in machine learning and computer graphics.'
        ELSE description
      END
    WHERE degree = 'Bachelor of Science in Computer Science'
      AND status = '3rd year'
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      technologies TEXT[] NOT NULL DEFAULT '{}',
      features TEXT[] NOT NULL DEFAULT '{}',
      output_summary TEXT NOT NULL DEFAULT '',
      repo_url TEXT,
      live_url TEXT,
      is_public BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query("ALTER TABLE portfolio_projects ADD COLUMN IF NOT EXISTS features TEXT[] NOT NULL DEFAULT '{}'")
  await pool.query("ALTER TABLE portfolio_projects ADD COLUMN IF NOT EXISTS output_summary TEXT NOT NULL DEFAULT ''")
  await pool.query('ALTER TABLE portfolio_projects ADD COLUMN IF NOT EXISTS image_url TEXT')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_skills (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      is_public BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (name, category)
    )
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_certificates (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      issued_on TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_data BYTEA NOT NULL,
      is_public BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query('ALTER TABLE portfolio_certificates ADD COLUMN IF NOT EXISTS image_url TEXT')
  await pool.query('ALTER TABLE portfolio_certificates ADD COLUMN IF NOT EXISTS credential_url TEXT')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_media (
      id BIGSERIAL PRIMARY KEY,
      mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
      file_data BYTEA NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      alt_text TEXT NOT NULL DEFAULT '',
      is_public BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query("ALTER TABLE portfolio_media ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT ''")
  await pool.query("ALTER TABLE portfolio_media ADD COLUMN IF NOT EXISTS alt_text TEXT NOT NULL DEFAULT ''")
  await pool.query('ALTER TABLE portfolio_media ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_settings (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      profile_image_url TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await pool.query('INSERT INTO portfolio_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING')
  await pool.query('ALTER TABLE portfolio_certificates ALTER COLUMN file_name DROP NOT NULL')
  await pool.query('ALTER TABLE portfolio_certificates ALTER COLUMN mime_type DROP NOT NULL')
  await pool.query('ALTER TABLE portfolio_certificates ALTER COLUMN file_data DROP NOT NULL')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS portfolio_data_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await seedInitialPortfolioContent()
}

const seedInitialPortfolioContent = async () => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const migration = await client.query(
      `INSERT INTO portfolio_data_migrations (version)
       VALUES ('initial-portfolio-content-v1')
       ON CONFLICT (version) DO NOTHING
       RETURNING version`,
    )

    if (migration.rowCount > 0) {
      for (let index = 0; index < initialProjects.length; index += 1) {
        const project = initialProjects[index]
        await client.query(
          `INSERT INTO portfolio_projects
            (title, category, description, technologies, features, output_summary, repo_url, live_url, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            project.title,
            project.category,
            project.description,
            project.technologies,
            project.features,
            project.outputSummary,
            project.repoUrl || null,
            project.liveUrl || null,
            index,
          ],
        )
      }

      for (let index = 0; index < initialSkills.length; index += 1) {
        const [name, category] = initialSkills[index]
        await client.query(
          'INSERT INTO portfolio_skills (name, category, sort_order) VALUES ($1, $2, $3)',
          [name, category, index],
        )
      }
    }

    const projectDetailsMigration = await client.query(
      `INSERT INTO portfolio_data_migrations (version)
       VALUES ('project-details-and-link-repair-v2')
       ON CONFLICT (version) DO NOTHING
       RETURNING version`,
    )

    if (projectDetailsMigration.rowCount > 0) {
      for (let index = 0; index < initialProjects.length; index += 1) {
        const project = initialProjects[index]
        const updated = await client.query(
          `UPDATE portfolio_projects
           SET category = $2, description = $3, technologies = $4, features = $5,
             output_summary = $6, repo_url = $7, live_url = NULL, is_public = TRUE,
             sort_order = $8, updated_at = NOW()
           WHERE lower(title) = lower($1)`,
          [
            project.title,
            project.category,
            project.description,
            project.technologies,
            project.features,
            project.outputSummary,
            project.repoUrl,
            index,
          ],
        )

        if (updated.rowCount === 0) {
          await client.query(
            `INSERT INTO portfolio_projects
              (title, category, description, technologies, features, output_summary, repo_url, live_url, sort_order)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, $8)`,
            [
              project.title,
              project.category,
              project.description,
              project.technologies,
              project.features,
              project.outputSummary,
              project.repoUrl,
              index,
            ],
          )
        }
      }

      await client.query(`
        UPDATE portfolio_projects
        SET repo_url = NULL, updated_at = NOW()
        WHERE repo_url ILIKE 'https://github.com/alemusewnet/%'
      `)
      await client.query(`
        UPDATE portfolio_projects
        SET live_url = NULL, updated_at = NOW()
        WHERE live_url ILIKE 'https://alemusewnet.github.io/%'
      `)
    }

    await client.query('COMMIT')
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch (rollbackError) {
      console.error('Failed to roll back initial portfolio content:', rollbackError)
    }
    throw error
  } finally {
    client.release()
  }
}

const readCookie = (req, name) => {
  const cookies = req.headers.cookie || ''
  const entry = cookies.split(';').map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(`${name}=`))
  return entry ? entry.slice(name.length + 1) : null
}

const createAdminSession = () => {
  const payload = Buffer.from(JSON.stringify({
    expiresAt: Date.now() + sessionLifetimeSeconds * 1000,
  })).toString('base64url')
  const signature = createHmac('sha256', adminSessionSecret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

const hasValidAdminSession = (req) => {
  if (!adminSessionSecret) return false
  const token = readCookie(req, sessionCookieName)
  if (!token) return false

  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return false

  const expected = Buffer.from(createHmac('sha256', adminSessionSecret).update(payload).digest('base64url'))
  const actual = Buffer.from(signature)
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return Number.isSafeInteger(session.expiresAt) && session.expiresAt > Date.now()
  } catch {
    return false
  }
}

const setAdminCookie = (res, token, maxAge = sessionLifetimeSeconds) => {
  const production = process.env.NODE_ENV === 'production'
  const sameSite = production ? 'None' : 'Strict'
  const secure = production ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `${sessionCookieName}=${token}; HttpOnly; SameSite=${sameSite}; Path=/api/admin; Max-Age=${maxAge}${secure}`,
  )
}

const requireTrustedAdminOrigin = (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS' &&
      !isAllowedFrontendOrigin(req.get('origin'))) {
    res.status(403).json({ error: 'Admin requests must come from the configured portfolio origin.' })
    return
  }
  next()
}

const requireAdmin = (req, res, next) => {
  if (!hasValidAdminSession(req)) {
    res.status(401).json({ error: 'Admin sign-in is required.' })
    return
  }
  next()
}

const optionalHttpUrl = (value) => {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : false
  } catch {
    return false
  }
}

const optionalImageUrl = (value) => {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') return false
  if (/^\/api\/media\/\d+$/.test(value)) return value
  return optionalHttpUrl(value)
}

const validateProjectBody = (body) => {
  const { title, category, description, technologies } = body
  const features = body.features ?? []
  const outputSummary = body.outputSummary ?? ''
  if (typeof title !== 'string' || !title.trim() || title.length > 150) return null
  if (typeof category !== 'string' || !category.trim() || category.length > 80) return null
  if (typeof description !== 'string' || !description.trim() || description.length > 2000) return null
  if (!Array.isArray(technologies) || technologies.length > 20 ||
      technologies.some((item) => typeof item !== 'string' || !item.trim() || item.length > 80)) return null
  if (!Array.isArray(features) || features.length > 12 ||
      features.some((item) => typeof item !== 'string' || !item.trim() || item.length > 200)) return null
  if (typeof outputSummary !== 'string' || outputSummary.length > 1000) return null

  const repoUrl = optionalHttpUrl(body.repoUrl)
  const liveUrl = optionalHttpUrl(body.liveUrl)
  const imageUrl = optionalImageUrl(body.imageUrl)
  if (repoUrl === false || liveUrl === false || imageUrl === false) return null

  return {
    title: title.trim(),
    category: category.trim(),
    description: description.trim(),
    technologies: technologies.map((item) => item.trim()),
    features: features.map((item) => item.trim()),
    outputSummary: outputSummary.trim(),
    repoUrl,
    liveUrl,
    imageUrl,
    isPublic: body.isPublic !== false,
  }
}

const validateSkillBody = (body) => {
  if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 100) return null
  if (typeof body.category !== 'string' || !body.category.trim() || body.category.length > 100) return null
  return {
    name: body.name.trim(),
    category: body.category.trim(),
    isPublic: body.isPublic !== false,
  }
}

const validateEducationBody = (body) => {
  const { degree, institution = '', status = '', description = '', period = '' } = body
  const displayOrder = Number(body.displayOrder ?? 0)
  if (typeof degree !== 'string' || !degree.trim() || degree.length > 180 ||
      typeof institution !== 'string' || institution.length > 180 ||
      typeof status !== 'string' || status.length > 100 ||
      typeof description !== 'string' || description.length > 1000 ||
      typeof period !== 'string' || period.length > 100 ||
      !Number.isSafeInteger(displayOrder) || displayOrder < 0) return null
  return {
    degree: degree.trim(),
    institution: institution.trim(),
    status: status.trim(),
    description: description.trim(),
    period: period.trim(),
    displayOrder,
  }
}

const validId = (id) => /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0
const certificateFileName = (name) => name.replace(/[^\w.-]+/g, '_').slice(0, 180) || 'certificate'
const hasValidCertificateSignature = (file) => {
  if (file.mimetype === 'application/pdf') return file.buffer.subarray(0, 5).toString() === '%PDF-'
  if (file.mimetype === 'image/jpeg') {
    return file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff
  }
  if (file.mimetype === 'image/png') {
    return file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  }
  return false
}

const hasValidImageSignature = (file) => {
  if (file.mimetype === 'image/jpeg') {
    return file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff
  }
  if (file.mimetype === 'image/png') {
    return file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  }
  if (file.mimetype === 'image/webp') {
    return file.buffer.subarray(0, 4).toString() === 'RIFF' &&
      file.buffer.subarray(8, 12).toString() === 'WEBP'
  }
  return false
}

app.use('/api/admin', requireTrustedAdminOrigin)

app.get('/api/admin/session', (req, res) => {
  res.json({ authenticated: hasValidAdminSession(req) })
})

const handleMediaUpload = async (req, res) => {
  if (!req.file || !hasValidImageSignature(req.file)) {
    res.status(400).json({ error: 'Choose a valid JPEG, PNG, or WebP image (maximum 3 MB).' })
    return
  }
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : ''
  const altText = typeof req.body.altText === 'string' ? req.body.altText.trim() : ''
  if (title.length > 180 || altText.length > 300) {
    res.status(400).json({ error: 'Image title or description is too long.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO portfolio_media (mime_type, file_data, title, alt_text, is_public)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, title, alt_text AS "altText",
        is_public AS "isPublic"`,
      [
        req.file.mimetype,
        req.file.buffer,
        title || certificateFileName(req.file.originalname),
        altText,
        req.body.isPublic === 'true',
      ],
    )
    res.status(201).json({
      media: rows[0],
      imageUrl: `/api/media/${rows[0].id}`,
    })
  } catch (error) {
    console.error('Failed to store uploaded image:', error)
    res.status(500).json({ error: 'Unable to store the uploaded image.' })
  }
}
app.post(['/api/admin/upload', '/api/admin/media'], requireAdmin, imageUpload.single('file'), handleMediaUpload)
app.post('/api/media', requireTrustedAdminOrigin, requireAdmin, imageUpload.single('file'), handleMediaUpload)
app.post('/api/admin/login', (req, res) => {
  if (!adminPassword || !adminSessionSecret || adminSessionSecret.length < 32) {
    res.status(503).json({ error: 'Admin access is not configured. Set ADMIN_PASSWORD and a 32-character ADMIN_SESSION_SECRET.' })
    return
  }

  const now = Date.now()
  const ip = req.ip || 'unknown'
  const existingAttempt = loginFailures.get(ip)
  if (existingAttempt && existingAttempt.resetAt <= now) loginFailures.delete(ip)
  const attempt = loginFailures.get(ip)
  if (attempt && attempt.count >= 5) {
    res.status(429).json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' })
    return
  }

  const supplied = typeof req.body?.password === 'string' ? Buffer.from(req.body.password) : Buffer.alloc(0)
  const expected = Buffer.from(adminPassword)
  const passwordMatches = supplied.length === expected.length && timingSafeEqual(supplied, expected)

  if (!passwordMatches) {
    const current = loginFailures.get(ip)
    loginFailures.set(ip, {
      count: current ? current.count + 1 : 1,
      resetAt: current?.resetAt || now + 15 * 60 * 1000,
    })
    res.status(401).json({ error: 'Incorrect admin password.' })
    return
  }

  loginFailures.delete(ip)
  setAdminCookie(res, createAdminSession())
  res.json({ authenticated: true })
})

app.post('/api/admin/logout', (req, res) => {
  setAdminCookie(res, '', 0)
  res.json({ authenticated: false })
})

app.use('/api/admin', requireAdmin)

app.get(['/api/portfolio/projects', '/api/projects'], async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, title, category, description, technologies,
        features, output_summary AS "outputSummary",
        repo_url AS "repoUrl", live_url AS "liveUrl", image_url AS "imageUrl"
      FROM portfolio_projects
      WHERE is_public = TRUE
      ORDER BY sort_order ASC, created_at DESC, id DESC
    `)
    res.json({ projects: rows })
  } catch (error) {
    console.error('Failed to load portfolio projects:', error)
    res.status(500).json({ error: 'Unable to load portfolio projects.' })
  }
})

app.get('/api/media/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid image ID.' })
    return
  }

  try {
    const { rows } = await pool.query(`
      SELECT media.mime_type, media.file_data
      FROM portfolio_media media
      WHERE media.id = $1 AND (media.is_public = TRUE OR
        EXISTS (
          SELECT 1 FROM portfolio_projects project
          WHERE project.image_url = '/api/media/' || media.id::TEXT AND project.is_public = TRUE
        ) OR EXISTS (
          SELECT 1 FROM portfolio_certificates certificate
          WHERE certificate.image_url = '/api/media/' || media.id::TEXT AND certificate.is_public = TRUE
        ) OR EXISTS (
          SELECT 1 FROM portfolio_settings settings
          WHERE settings.id = 1 AND settings.profile_image_url = '/api/media/' || media.id::TEXT
        )
      )
    `, [req.params.id])
    if (rows.length === 0) {
      res.status(404).json({ error: 'Image not found.' })
      return
    }

    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Cache-Control', 'public, max-age=3600')
    res.type(rows[0].mime_type).send(rows[0].file_data)
  } catch (error) {
    console.error('Failed to load portfolio image:', error)
    res.status(500).json({ error: 'Unable to load image.' })
  }
})

app.get(['/api/portfolio/media', '/api/media'], async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, COALESCE(NULLIF(title, ''), 'Image ' || id::TEXT) AS title,
        alt_text AS "altText",
        '/api/media/' || id::TEXT AS "imageUrl"
      FROM portfolio_media
      WHERE is_public = TRUE
      ORDER BY created_at DESC, id DESC
    `)
    res.json({ media: rows })
  } catch (error) {
    console.error('Failed to load public portfolio media:', error)
    res.status(500).json({ error: 'Unable to load public images.' })
  }
})

app.get('/api/portfolio/settings', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT profile_image_url AS "profileImageUrl" FROM portfolio_settings WHERE id = 1',
    )
    const savedProfileImageUrl = rows[0]?.profileImageUrl
    const profileImageUrl = savedProfileImageUrl === '/profile.jpg'
      ? '/profile1.png'
      : savedProfileImageUrl || '/profile1.png'
    res.json({ profileImageUrl })
  } catch (error) {
    console.error('Failed to load public portfolio settings:', error)
    res.status(500).json({ error: 'Unable to load portfolio settings.' })
  }
})

app.get(['/api/portfolio/skills', '/api/skills'], async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, name, category
      FROM portfolio_skills
      WHERE is_public = TRUE
      ORDER BY category ASC, sort_order ASC, name ASC
    `)
    res.json({ skills: rows })
  } catch (error) {
    console.error('Failed to load portfolio skills:', error)
    res.status(500).json({ error: 'Unable to load portfolio skills.' })
  }
})

app.get(['/api/portfolio/certificates', '/api/certificates'], async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, title, issuer, issued_on AS "issuedOn", description,
        image_url AS "imageUrl", credential_url AS "credentialUrl",
        file_name AS "fileName",
        CASE WHEN file_data IS NOT NULL AND mime_type LIKE 'image/%'
          THEN '/api/portfolio/certificates/' || id::TEXT || '/file'
          ELSE NULL
        END AS "uploadedImageUrl",
        CASE WHEN file_data IS NOT NULL
          THEN '/api/portfolio/certificates/' || id::TEXT || '/file'
          ELSE NULL
        END AS "fileUrl"
      FROM portfolio_certificates
      WHERE is_public = TRUE
      ORDER BY issued_on DESC, id DESC
    `)
    res.json({ certificates: rows })
  } catch (error) {
    console.error('Failed to load public certificates:', error)
    res.status(500).json({ error: 'Unable to load certificates.' })
  }
})

app.get('/api/education', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, degree, institution, status, description, period
      FROM education
      ORDER BY display_order ASC, id ASC
    `)
    res.json({ education: rows })
  } catch (error) {
    console.error('Failed to load education:', error)
    res.status(500).json({ error: 'Unable to load education.' })
  }
})

app.get('/api/portfolio/summary', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT COUNT(*)::INTEGER AS project_count FROM portfolio_projects WHERE is_public = TRUE',
    )
    res.json({ projectCount: rows[0].project_count })
  } catch (error) {
    console.error('Failed to load portfolio summary:', error)
    res.status(500).json({ error: 'Unable to load portfolio summary.' })
  }
})

app.get('/api/portfolio/certificates/:id/file', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid certificate ID.' })
    return
  }

  try {
    const { rows } = await pool.query(
      'SELECT file_name, mime_type, file_data FROM portfolio_certificates WHERE id = $1 AND is_public = TRUE AND file_data IS NOT NULL',
      [req.params.id],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Certificate not found.' })
      return
    }
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Content-Disposition', `inline; filename="${certificateFileName(rows[0].file_name)}"`)
    res.type(rows[0].mime_type).send(rows[0].file_data)
  } catch (error) {
    console.error('Failed to load public certificate file:', error)
    res.status(500).json({ error: 'Unable to load certificate file.' })
  }
})

app.get('/api/admin/projects', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, title, category, description, technologies,
        features, output_summary AS "outputSummary",
        repo_url AS "repoUrl", live_url AS "liveUrl", image_url AS "imageUrl",
        is_public AS "isPublic"
      FROM portfolio_projects
      ORDER BY sort_order ASC, created_at DESC, id DESC
    `)
    res.json({ projects: rows })
  } catch (error) {
    console.error('Failed to load admin projects:', error)
    res.status(500).json({ error: 'Unable to load projects.' })
  }
})

app.get('/api/admin/education', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, degree, institution, status, description, period,
        display_order AS "displayOrder"
      FROM education
      ORDER BY display_order ASC, id ASC
    `)
    res.json({ education: rows })
  } catch (error) {
    console.error('Failed to load admin education:', error)
    res.status(500).json({ error: 'Unable to load education.' })
  }
})

app.post('/api/admin/education', async (req, res) => {
  const education = validateEducationBody(req.body || {})
  if (!education) {
    res.status(400).json({ error: 'Enter a degree and valid education details.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO education (degree, institution, status, description, period, display_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, degree, institution, status, description, period,
        display_order AS "displayOrder"`,
      [
        education.degree,
        education.institution,
        education.status,
        education.description,
        education.period,
        education.displayOrder,
      ],
    )
    res.status(201).json({ education: rows[0] })
  } catch (error) {
    console.error('Failed to create education record:', error)
    res.status(500).json({ error: 'Unable to save education.' })
  }
})

app.put('/api/admin/education/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid education ID.' })
    return
  }
  const education = validateEducationBody(req.body || {})
  if (!education) {
    res.status(400).json({ error: 'Enter a degree and valid education details.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `UPDATE education
       SET degree = $1, institution = $2, status = $3, description = $4,
        period = $5, display_order = $6
       WHERE id = $7
       RETURNING id, degree, institution, status, description, period,
        display_order AS "displayOrder"`,
      [
        education.degree,
        education.institution,
        education.status,
        education.description,
        education.period,
        education.displayOrder,
        req.params.id,
      ],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Education record not found.' })
      return
    }
    res.json({ education: rows[0] })
  } catch (error) {
    console.error('Failed to update education record:', error)
    res.status(500).json({ error: 'Unable to update education.' })
  }
})

app.get('/api/admin/media', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, COALESCE(NULLIF(title, ''), 'Image ' || id::TEXT) AS title,
        alt_text AS "altText", mime_type AS "mimeType",
        is_public AS "isPublic", '/api/media/' || id::TEXT AS "imageUrl"
      FROM portfolio_media
      ORDER BY created_at DESC, id DESC
    `)
    res.json({ media: rows })
  } catch (error) {
    console.error('Failed to load admin media:', error)
    res.status(500).json({ error: 'Unable to load media.' })
  }
})

app.get('/api/admin/settings', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT profile_image_url AS "profileImageUrl" FROM portfolio_settings WHERE id = 1',
    )
    res.json({ profileImageUrl: rows[0]?.profileImageUrl || '' })
  } catch (error) {
    console.error('Failed to load admin portfolio settings:', error)
    res.status(500).json({ error: 'Unable to load portfolio settings.' })
  }
})

app.put('/api/admin/settings', async (req, res) => {
  const imageUrl = optionalImageUrl(req.body?.profileImageUrl)
  if (imageUrl === false) {
    res.status(400).json({ error: 'Profile image must be an uploaded image or a valid HTTPS URL.' })
    return
  }

  try {
    if (imageUrl?.startsWith('/api/media/')) {
      const mediaId = imageUrl.slice('/api/media/'.length)
      const media = await pool.query('SELECT id FROM portfolio_media WHERE id = $1', [mediaId])
      if (media.rowCount === 0) {
        res.status(400).json({ error: 'The selected profile image does not exist.' })
        return
      }
    }

    await pool.query(
      `UPDATE portfolio_settings
       SET profile_image_url = $1, updated_at = NOW()
       WHERE id = 1`,
      [imageUrl],
    )
    res.json({ profileImageUrl: imageUrl || '' })
  } catch (error) {
    console.error('Failed to update portfolio settings:', error)
    res.status(500).json({ error: 'Unable to update portfolio settings.' })
  }
})

app.put('/api/admin/media/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid image ID.' })
    return
  }
  const { title, altText = '', isPublic } = req.body || {}
  if (typeof title !== 'string' || !title.trim() || title.length > 180 ||
      typeof altText !== 'string' || altText.length > 300 ||
      typeof isPublic !== 'boolean') {
    res.status(400).json({ error: 'Image details or visibility are invalid.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `UPDATE portfolio_media
       SET title = $1, alt_text = $2, is_public = $3
       WHERE id = $4
       RETURNING id, title, alt_text AS "altText", mime_type AS "mimeType",
        is_public AS "isPublic", '/api/media/' || id::TEXT AS "imageUrl"`,
      [title.trim(), altText.trim(), isPublic, req.params.id],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Image not found.' })
      return
    }
    res.json({ media: rows[0] })
  } catch (error) {
    console.error('Failed to update portfolio media:', error)
    res.status(500).json({ error: 'Unable to update image.' })
  }
})

app.delete('/api/admin/media/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid image ID.' })
    return
  }

  let client
  try {
    client = await pool.connect()
    await client.query('BEGIN')
    const imageUrl = `/api/media/${req.params.id}`
    await client.query('UPDATE portfolio_projects SET image_url = NULL WHERE image_url = $1', [imageUrl])
    await client.query('UPDATE portfolio_certificates SET image_url = NULL WHERE image_url = $1', [imageUrl])
    await client.query(
      'UPDATE portfolio_settings SET profile_image_url = NULL, updated_at = NOW() WHERE profile_image_url = $1',
      [imageUrl],
    )
    const result = await client.query('DELETE FROM portfolio_media WHERE id = $1', [req.params.id])
    if (result.rowCount === 0) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Image not found.' })
      return
    }
    await client.query('COMMIT')
    res.status(204).end()
  } catch (error) {
    try {
      if (client) await client.query('ROLLBACK')
    } catch (rollbackError) {
      console.error('Failed to roll back media deletion:', rollbackError)
    }
    console.error('Failed to delete portfolio media:', error)
    res.status(500).json({ error: 'Unable to delete image.' })
  } finally {
    if (client) client.release()
  }
})

app.post(['/api/admin/projects', '/api/projects'], requireTrustedAdminOrigin, requireAdmin, async (req, res) => {
  const project = validateProjectBody(req.body || {})
  if (!project) {
    res.status(400).json({ error: 'Enter a title, category, description, and valid technologies and project details. Links must use HTTPS.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO portfolio_projects
        (title, category, description, technologies, features, output_summary, repo_url, live_url, image_url, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, title, category, description, technologies,
        features, output_summary AS "outputSummary",
        repo_url AS "repoUrl", live_url AS "liveUrl", image_url AS "imageUrl",
        is_public AS "isPublic"`,
      [
        project.title,
        project.category,
        project.description,
        project.technologies,
        project.features,
        project.outputSummary,
        project.repoUrl,
        project.liveUrl,
        project.imageUrl,
        project.isPublic,
      ],
    )
    res.status(201).json({ project: rows[0] })
  } catch (error) {
    console.error('Failed to create portfolio project:', error)
    res.status(500).json({ error: 'Unable to save project.' })
  }
})

app.put(['/api/admin/projects/:id', '/api/projects/:id'], requireTrustedAdminOrigin, requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid project ID.' })
    return
  }
  const project = validateProjectBody(req.body || {})
  if (!project) {
    res.status(400).json({ error: 'Enter a title, category, description, and valid technologies and project details. Links must use HTTPS.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `UPDATE portfolio_projects
       SET title = $1, category = $2, description = $3, technologies = $4,
        features = $5, output_summary = $6, repo_url = $7, live_url = $8,
        image_url = $9, is_public = $10, updated_at = NOW()
       WHERE id = $11
       RETURNING id, title, category, description, technologies,
        features, output_summary AS "outputSummary",
        repo_url AS "repoUrl", live_url AS "liveUrl", image_url AS "imageUrl",
        is_public AS "isPublic"`,
      [
        project.title,
        project.category,
        project.description,
        project.technologies,
        project.features,
        project.outputSummary,
        project.repoUrl,
        project.liveUrl,
        project.imageUrl,
        project.isPublic,
        req.params.id,
      ],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Project not found.' })
      return
    }
    res.json({ project: rows[0] })
  } catch (error) {
    console.error('Failed to update portfolio project:', error)
    res.status(500).json({ error: 'Unable to update project.' })
  }
})

app.delete(['/api/admin/projects/:id', '/api/projects/:id'], requireTrustedAdminOrigin, requireAdmin, async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid project ID.' })
    return
  }

  try {
    const result = await pool.query('DELETE FROM portfolio_projects WHERE id = $1', [req.params.id])
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Project not found.' })
      return
    }
    res.status(204).end()
  } catch (error) {
    console.error('Failed to delete portfolio project:', error)
    res.status(500).json({ error: 'Unable to delete project.' })
  }
})

app.get('/api/admin/skills', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, name, category, is_public AS "isPublic"
      FROM portfolio_skills
      ORDER BY category ASC, sort_order ASC, name ASC
    `)
    res.json({ skills: rows })
  } catch (error) {
    console.error('Failed to load admin skills:', error)
    res.status(500).json({ error: 'Unable to load skills.' })
  }
})

app.post('/api/admin/skills', async (req, res) => {
  const skill = validateSkillBody(req.body || {})
  if (!skill) {
    res.status(400).json({ error: 'Skill name and category are required.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO portfolio_skills (name, category, is_public)
       VALUES ($1, $2, $3)
       RETURNING id, name, category, is_public AS "isPublic"`,
      [skill.name, skill.category, skill.isPublic],
    )
    res.status(201).json({ skill: rows[0] })
  } catch (error) {
    if (error.code === '23505') {
      res.status(409).json({ error: 'That skill already exists in this category.' })
      return
    }
    console.error('Failed to create portfolio skill:', error)
    res.status(500).json({ error: 'Unable to save skill.' })
  }
})

app.put('/api/admin/skills/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid skill ID.' })
    return
  }
  const skill = validateSkillBody(req.body || {})
  if (!skill) {
    res.status(400).json({ error: 'Skill name and category are required.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `UPDATE portfolio_skills
       SET name = $1, category = $2, is_public = $3
       WHERE id = $4
       RETURNING id, name, category, is_public AS "isPublic"`,
      [skill.name, skill.category, skill.isPublic, req.params.id],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Skill not found.' })
      return
    }
    res.json({ skill: rows[0] })
  } catch (error) {
    if (error.code === '23505') {
      res.status(409).json({ error: 'That skill already exists in this category.' })
      return
    }
    console.error('Failed to update portfolio skill:', error)
    res.status(500).json({ error: 'Unable to update skill.' })
  }
})

app.delete('/api/admin/skills/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid skill ID.' })
    return
  }

  try {
    const result = await pool.query('DELETE FROM portfolio_skills WHERE id = $1', [req.params.id])
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Skill not found.' })
      return
    }
    res.status(204).end()
  } catch (error) {
    console.error('Failed to delete portfolio skill:', error)
    res.status(500).json({ error: 'Unable to delete skill.' })
  }
})

app.get('/api/admin/certificates', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, title, issuer, issued_on AS "issuedOn", description,
        file_name AS "fileName", mime_type AS "mimeType",
        image_url AS "imageUrl", credential_url AS "credentialUrl",
        is_public AS "isPublic"
      FROM portfolio_certificates
      ORDER BY created_at DESC, id DESC
    `)
    res.json({ certificates: rows })
  } catch (error) {
    console.error('Failed to load admin certificates:', error)
    res.status(500).json({ error: 'Unable to load certificates.' })
  }
})

app.post('/api/admin/certificates', certificateUpload.single('file'), async (req, res) => {
  const {
    title,
    issuer = '',
    issuedOn = '',
    description = '',
    imageUrl: rawImageUrl = '',
    credentialUrl: rawCredentialUrl = '',
  } = req.body
  const imageUrl = optionalImageUrl(rawImageUrl)
  const credentialUrl = optionalHttpUrl(rawCredentialUrl)
  if (typeof title !== 'string' || !title.trim() || title.length > 180) {
    res.status(400).json({ error: 'Certificate title is required and must be 180 characters or fewer.' })
    return
  }
  if (typeof issuer !== 'string' || issuer.length > 180 ||
      typeof issuedOn !== 'string' || issuedOn.length > 40 ||
      typeof description !== 'string' || description.length > 1000 ||
      imageUrl === false || credentialUrl === false) {
    res.status(400).json({ error: 'Certificate details are too long or invalid.' })
    return
  }
  if (!req.file && !imageUrl && !credentialUrl) {
    res.status(400).json({ error: 'Upload a certificate file or image, or add a credential URL.' })
    return
  }
  if (req.file && !hasValidCertificateSignature(req.file)) {
    res.status(400).json({ error: 'The selected file contents do not match a valid PDF, JPG, or PNG file.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO portfolio_certificates
        (title, issuer, issued_on, description, file_name, mime_type, file_data, image_url, credential_url, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, title, issuer, issued_on AS "issuedOn",
        description, file_name AS "fileName", mime_type AS "mimeType",
        image_url AS "imageUrl", credential_url AS "credentialUrl",
        is_public AS "isPublic"`,
      [
        title.trim(),
        issuer.trim(),
        issuedOn.trim(),
        description.trim(),
        req.file ? certificateFileName(req.file.originalname) : null,
        req.file?.mimetype || null,
        req.file?.buffer || null,
        imageUrl,
        credentialUrl,
        req.body.isPublic === 'true',
      ],
    )
    res.status(201).json({ certificate: rows[0] })
  } catch (error) {
    console.error('Failed to save certificate:', error)
    res.status(500).json({ error: 'Unable to save certificate.' })
  }
})

app.put('/api/admin/certificates/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid certificate ID.' })
    return
  }
  const {
    title,
    issuer = '',
    issuedOn = '',
    description = '',
    imageUrl: rawImageUrl = '',
    credentialUrl: rawCredentialUrl = '',
    isPublic,
  } = req.body || {}
  const imageUrl = optionalImageUrl(rawImageUrl)
  const credentialUrl = optionalHttpUrl(rawCredentialUrl)
  if (typeof title !== 'string' || !title.trim() || title.length > 180 ||
      typeof issuer !== 'string' || issuer.length > 180 ||
      typeof issuedOn !== 'string' || issuedOn.length > 40 ||
      typeof description !== 'string' || description.length > 1000 ||
      imageUrl === false || credentialUrl === false ||
      typeof isPublic !== 'boolean') {
    res.status(400).json({ error: 'Certificate details or visibility are invalid.' })
    return
  }

  try {
    const { rows } = await pool.query(
      `UPDATE portfolio_certificates
       SET title = $1, issuer = $2, issued_on = $3, description = $4,
        image_url = $5, credential_url = $6, is_public = $7
       WHERE id = $8
       RETURNING id, title, issuer, issued_on AS "issuedOn", description,
        file_name AS "fileName", mime_type AS "mimeType",
        image_url AS "imageUrl", credential_url AS "credentialUrl",
        is_public AS "isPublic"`,
      [
        title.trim(),
        issuer.trim(),
        issuedOn.trim(),
        description.trim(),
        imageUrl,
        credentialUrl,
        isPublic,
        req.params.id,
      ],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Certificate not found.' })
      return
    }
    res.json({ certificate: rows[0] })
  } catch (error) {
    console.error('Failed to update certificate:', error)
    res.status(500).json({ error: 'Unable to update certificate.' })
  }
})

app.get('/api/admin/certificates/:id/file', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid certificate ID.' })
    return
  }

  try {
    const { rows } = await pool.query(
      'SELECT file_name, mime_type, file_data FROM portfolio_certificates WHERE id = $1 AND file_data IS NOT NULL',
      [req.params.id],
    )
    if (rows.length === 0) {
      res.status(404).json({ error: 'Certificate not found.' })
      return
    }
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Content-Disposition', `inline; filename="${certificateFileName(rows[0].file_name)}"`)
    res.type(rows[0].mime_type).send(rows[0].file_data)
  } catch (error) {
    console.error('Failed to load admin certificate file:', error)
    res.status(500).json({ error: 'Unable to load certificate file.' })
  }
})

app.delete('/api/admin/certificates/:id', async (req, res) => {
  if (!validId(req.params.id)) {
    res.status(400).json({ error: 'Invalid certificate ID.' })
    return
  }

  try {
    const result = await pool.query('DELETE FROM portfolio_certificates WHERE id = $1', [req.params.id])
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Certificate not found.' })
      return
    }
    res.status(204).end()
  } catch (error) {
    console.error('Failed to delete certificate:', error)
    res.status(500).json({ error: 'Unable to delete certificate.' })
  }
})

app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {}
  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim() : ''
  const normalizedMessage = typeof message === 'string' ? message.trim() : ''

  if (!normalizedName || normalizedName.length > 120 || /[\r\n]/.test(normalizedName) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254 ||
      !normalizedMessage || normalizedMessage.length > 10000) {
    res.status(400).json({ status: 'error', message: 'Name, email, and message are required.' })
    return
  }

  if (!contactMailer) {
    res.status(503).json({
      status: 'error',
      message: 'Email delivery is not configured yet. Please email alemusewnet210@gmail.com directly.',
    })
    return
  }

  const now = Date.now()
  const ip = req.ip || 'unknown'
  const previous = contactSubmissions.get(ip)
  if (!previous || previous.resetAt <= now) {
    contactSubmissions.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 })
  } else if (previous.count >= 5) {
    res.status(429).json({ status: 'error', message: 'Too many messages. Please try again in 15 minutes.' })
    return
  } else {
    contactSubmissions.set(ip, { ...previous, count: previous.count + 1 })
  }

  try {
    await contactMailer.sendMail({
      from: process.env.SMTP_FROM || smtpUser,
      to: contactRecipient,
      replyTo: { name: normalizedName, address: normalizedEmail },
      subject: 'New portfolio contact form message',
      text: `Name: ${normalizedName}\nEmail: ${normalizedEmail}\n\nMessage:\n${normalizedMessage}`,
    })
  } catch (error) {
    console.error('Failed to deliver contact email:', error)
    res.status(502).json({
      status: 'error',
      message: 'Your message could not be emailed right now. Please email alemusewnet210@gmail.com directly.',
    })
    return
  }

  try {
    await pool.query(
      'INSERT INTO contact_messages (name, email, message) VALUES ($1, $2, $3)',
      [normalizedName, normalizedEmail, normalizedMessage],
    )
    res.status(201).json({ status: 'success', message: 'Your message was emailed and saved successfully.' })
  } catch (error) {
    console.error('Contact email was delivered but could not be saved to PostgreSQL:', error)
    res.status(202).json({
      status: 'success',
      message: 'Your message was emailed successfully, but a database copy could not be saved.',
    })
  }
})

app.get('/api/likes', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT likes_count FROM portfolio_stats WHERE id = 1')
    res.json({ count: Number(rows[0].likes_count) })
  } catch (error) {
    console.error('Failed to load likes:', error)
    res.status(500).json({ error: 'Unable to load likes' })
  }
})

app.post('/api/likes', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'UPDATE portfolio_stats SET likes_count = likes_count + 1 WHERE id = 1 RETURNING likes_count',
    )
    res.json({ count: Number(rows[0].likes_count) })
  } catch (error) {
    console.error('Failed to update likes:', error)
    res.status(500).json({ error: 'Unable to update likes' })
  }
})

app.get('/api/github/projects', async (req, res) => {
  res.set('Cache-Control', 'no-store')

  if (githubProjectsCache && Date.now() - githubProjectsFetchedAt < githubProjectsCacheDuration) {
    res.json(githubProjectsCache)
    return
  }

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(githubUsername)}/repos?type=owner&sort=updated&per_page=100`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'personal-website-portfolio',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      },
    )

    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`)
    const repositories = await response.json()
    if (!Array.isArray(repositories)) throw new Error('GitHub returned an invalid repository list')

    const projects = repositories
      .filter((repository) =>
        repository.private === false &&
        repository.fork === false &&
        repository.archived === false &&
        repository.name.toLowerCase() !== 'personal-website',
      )
      .map((repository) => ({
        id: repository.full_name,
        name: repository.name,
        fullName: repository.full_name,
        htmlUrl: repository.html_url,
        language: repository.language,
      }))

    githubProjectsCache = {
      username: githubUsername,
      projects,
      syncedAt: new Date().toISOString(),
    }
    githubProjectsFetchedAt = Date.now()
    res.json(githubProjectsCache)
  } catch (error) {
    console.error('Failed to load public GitHub projects:', error)
    res.status(502).json({ error: 'Unable to load public GitHub projects right now.' })
  }
})

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    res.status(status).json({
      error: error.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded files must be 3 MB or smaller.'
        : 'Only one file can be uploaded at a time.',
    })
    return
  }
  if (error.message === 'Certificates must be PDF, JPEG, or PNG files.') {
    res.status(400).json({ error: error.message })
    return
  }
  if (error.message === 'Images must be JPEG, PNG, or WebP files.') {
    res.status(400).json({ error: error.message })
    return
  }
  console.error('Unhandled API error:', error)
  res.status(500).json({ error: 'An unexpected server error occurred.' })
})

const startServer = async () => {
  try {
    await initializeDatabase()
    const server = app.listen(port, () => {
      console.log(`Portfolio API is running on port ${port}`)
    })
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Portfolio API cannot start: port ${port} is already in use. Stop the existing server before starting another.`)
      } else {
        console.error('Portfolio API failed to start:', error)
      }
      process.exit(1)
    })

    let isShuttingDown = false
    const shutdown = (signal) => {
      if (isShuttingDown) return
      isShuttingDown = true
      console.log(`Received ${signal}; shutting down Portfolio API...`)

      const forceCloseTimeout = setTimeout(() => server.closeAllConnections?.(), 5000)
      forceCloseTimeout.unref()
      server.close(async (error) => {
        clearTimeout(forceCloseTimeout)
        if (error) {
          console.error('Portfolio API failed to close cleanly:', error)
          process.exitCode = 1
        }
        try {
          await pool.end()
          console.log('Portfolio API stopped.')
        } catch (poolError) {
          console.error('Failed to close the database pool:', poolError)
          process.exitCode = 1
        }
      })
    }

    process.once('SIGINT', () => shutdown('SIGINT'))
    process.once('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error('Unable to initialize the PostgreSQL database:', error)
    process.exit(1)
  }
}

export { app, pool, initializeDatabase }
export default app

if (!process.env.VERCEL) {
  startServer()
}
