import 'dotenv/config'
import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'

const apiPort = Number(process.env.PORT || 5001)
if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
  console.error('PORT must be an integer between 1 and 65535.')
  process.exit(1)
}

const ports = [...new Set([apiPort, 5173])]

const getWindowsListeners = () => {
  const command = [
    `$ports = @(${ports.join(',')})`,
    '$ports | ForEach-Object { $port = $_; Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue | ForEach-Object { "$($_.OwningProcess):$port" } }',
  ].join('; ')
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8' })

  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.trim() || 'PowerShell could not inspect listening ports.')

  const listeners = new Map()
  for (const [, rawPid, rawPort] of result.stdout.matchAll(/^\s*(\d+):(\d+)\s*$/gm)) {
    const pid = Number(rawPid)
    const port = Number(rawPort)
    listeners.set(pid, [...(listeners.get(pid) || []), port])
  }
  return listeners
}

const getUnixListeners = (port) => {
  const result = spawnSync('lsof', ['-nP', '-t', `-iTCP:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
  if (result.error?.code !== 'ENOENT') {
    if (result.error) throw result.error
    if (result.status > 1) throw new Error(result.stderr.trim() || `lsof could not inspect port ${port}.`)
    return new Set((result.stdout.match(/^\s*\d+\s*$/gm) || []).map((pid) => Number(pid.trim())))
  }

  const fallback = spawnSync('fuser', ['-n', 'tcp', String(port)], { encoding: 'utf8' })
  if (fallback.error) throw new Error('Install lsof or fuser to stop development servers by port.')
  if (fallback.status > 1) throw new Error(fallback.stderr.trim() || `fuser could not inspect port ${port}.`)

  const output = `${fallback.stdout}\n${fallback.stderr}`
  return new Set([...output.matchAll(/(?:^|[\s:])(\d+)(?=\s|$)/g)].map((match) => Number(match[1])))
}

const findListeners = () => {
  const listeners = new Map()
  if (process.platform === 'win32') {
    return getWindowsListeners()
  }

  for (const port of ports) {
    for (const pid of getUnixListeners(port)) {
      listeners.set(pid, [...(listeners.get(pid) || []), port])
    }
  }
  return listeners
}

const sendTermination = (pid, force = false) => {
  if (pid <= 4 || pid === process.pid) {
    throw new Error(`Refusing to terminate protected process ${pid}.`)
  }

  if (process.platform === 'win32') {
    const args = [...(force ? ['/F'] : []), '/PID', String(pid)]
    spawnSync('taskkill.exe', args, { encoding: 'utf8' })
    return
  }

  try {
    process.kill(pid, force ? 'SIGKILL' : 'SIGTERM')
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
  }
}

const waitForTargetsToExit = async (targetPids, timeoutMs) => {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const listeners = findListeners()
    const remaining = [...listeners.keys()].filter((pid) => targetPids.has(pid))
    if (remaining.length === 0) return []
    await delay(200)
  }
  const listeners = findListeners()
  return [...listeners.keys()].filter((pid) => targetPids.has(pid))
}

const stopDevServers = async () => {
  const initialListeners = findListeners()
  if (initialListeners.size === 0) {
    console.log(`No processes are listening on development ports ${ports.join(' and ')}.`)
    return
  }

  const targetPids = new Set(initialListeners.keys())
  for (const pid of targetPids) sendTermination(pid)

  let remainingPids = await waitForTargetsToExit(targetPids, 5000)
  for (const pid of remainingPids) sendTermination(pid, true)
  remainingPids = await waitForTargetsToExit(targetPids, 2000)

  if (remainingPids.length > 0) {
    throw new Error(`Could not stop listener process(es): ${remainingPids.join(', ')}.`)
  }

  for (const [pid, listeningPorts] of initialListeners) {
    console.log(`Stopped PID ${pid} listening on port(s) ${listeningPorts.join(', ')}.`)
  }

  const newListeners = findListeners()
  if (newListeners.size > 0) {
    const details = [...newListeners].map(([pid, listeningPorts]) => `${pid} (${listeningPorts.join(', ')})`)
    throw new Error(`New process(es) started listening during cleanup: ${details.join('; ')}.`)
  }
}

stopDevServers().catch((error) => {
  console.error('Unable to stop development servers:', error.message)
  process.exitCode = 1
})