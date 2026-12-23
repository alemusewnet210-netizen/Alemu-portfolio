import 'dotenv/config'
import { createConnection } from 'node:net'
import process from 'node:process'

const ports = [
  { name: 'Portfolio API', number: Number(process.env.PORT || 5001) },
  { name: 'Vite', number: 5173 },
]
const viteOnly = process.argv[2] === 'vite'
const portsToCheck = viteOnly ? ports.filter(({ name }) => name === 'Vite') : ports

const isPortInUse = (port) => new Promise((resolve, reject) => {
  const socket = createConnection({ host: 'localhost', port })
  socket.setTimeout(1000)
  socket.once('connect', () => {
    socket.destroy()
    resolve(true)
  })
  socket.once('timeout', () => {
    socket.destroy()
    resolve(false)
  })
  socket.once('error', (error) => {
    if (error.code === 'ECONNREFUSED') {
      resolve(false)
      return
    }
    reject(error)
  })
})

const checkPorts = async () => {
  const conflicts = []
  for (const port of portsToCheck) {
    if (await isPortInUse(port.number)) conflicts.push(port)
  }

  if (conflicts.length === 0) return

  const target = viteOnly ? 'Vite dev server' : 'development stack'
  console.error(`Cannot start the ${target}; ${conflicts.map(({ name, number }) => `${name} port ${number}`).join(' and ')} ${conflicts.length === 1 ? 'is' : 'are'} already in use.`)
  console.error('The portfolio may already be running at http://localhost:5173. Use the existing page, or run `npm run dev:restart` to stop these port listeners and restart cleanly.')
  process.exitCode = 1
}

checkPorts().catch((error) => {
  console.error('Unable to check development ports:', error)
  process.exitCode = 1
})
