import app, { initializeDatabase } from '../server.js'

let databaseReady

export default async function handler(req, res) {
  try {
    if (!databaseReady) {
      databaseReady = initializeDatabase()
    }

    await databaseReady
    return app(req, res)
  } catch (error) {
    console.error('Unable to initialize the Vercel portfolio API:', error)
    return res.status(500).json({ error: 'Unable to initialize the portfolio API.' })
  }
}
