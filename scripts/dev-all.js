import 'dotenv/config'
import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'

const apiPort = Number(process.env.PORT || 5001)
let children = []
let isShuttingDown = false
let startupComplete = false
let exitCode = 0
let shutdownTimeout

const maybeFinish = () => {
  if (!startupComplete) return
  if (children.every((child) => child.exitCode !== null || child.signalCode !== null)) {
    clearTimeout(shutdownTimeout)
    process.exitCode = exitCode
  }
}

const shutdown = (signal) => {
  if (isShuttingDown) return
  isShuttingDown = true
  const childSignal = signal === 'SIGINT' ? 'SIGTERM' : signal

  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill(childSignal)
  }

  shutdownTimeout = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    }
  }, 5000)
  shutdownTimeout.unref()
}

const startService = (name, args) => {
  const child = spawn(process.execPath, args, { stdio: 'inherit' })
  children.push(child)
  child.once('error', (error) => {
    console.error(`Unable to start ${name}:`, error)
    exitCode = 1
    shutdown('SIGTERM')
    maybeFinish()
  })
  child.once('exit', (code) => {
    if (!isShuttingDown) {
      if (code !== 0) exitCode = code || 1
      shutdown('SIGTERM')
    }
    maybeFinish()
  })
  return child
}

const waitForApi = async (apiProcess) => {
  const deadline = Date.now() + 60000
  while (!isShuttingDown && Date.now() < deadline) {
    if (apiProcess.exitCode !== null || apiProcess.signalCode !== null) return false

    const isListening = await new Promise((resolve) => {
      const socket = createConnection({ host: '127.0.0.1', port: apiPort })
      socket.setTimeout(500)
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('error', () => {
        socket.destroy()
        resolve(false)
      })
      socket.once('timeout', () => {
        socket.destroy()
        resolve(false)
      })
    })

    if (isListening) return true
    await delay(100)
  }
  return false
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))

const startDevelopmentStack = async () => {
  const apiProcess = startService('Portfolio API', ['server.js'])
  const apiReady = await waitForApi(apiProcess)

  if (!apiReady && !isShuttingDown) {
    console.error(`Portfolio API did not start listening on port ${apiPort}.`)
    exitCode = 1
    shutdown('SIGTERM')
  }

  if (apiReady && !isShuttingDown) {
    startService('Vite', ['node_modules/vite/bin/vite.js'])
  }

  startupComplete = true
  maybeFinish()
}

startDevelopmentStack().catch((error) => {
  console.error('Unable to start the development stack:', error)
  exitCode = 1
  shutdown('SIGTERM')
  startupComplete = true
  maybeFinish()
})