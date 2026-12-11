import { SpeedTestError } from './speed.mjs'

const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173'])

export function createDiscoveryHandler(discoverDevices, checkInternet, checkSpeed) {
  let scanning = false
  let internetCheck = null
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    const headers = {
      '/api/discover': 'x-homefield-scan',
      '/api/internet': 'x-homefield-internet',
      '/api/speed': 'x-homefield-speed',
    }
    const header = headers[request.url]
    if (request.method !== 'POST' || !header) {
      response.writeHead(404).end(JSON.stringify({ error: 'Not found.' }))
      return
    }
    if (!allowedOrigins.has(request.headers.origin) || request.headers[header] !== '1') {
      response.writeHead(403).end(JSON.stringify({ error: 'This request is not allowed.' }))
      return
    }
    if (request.url === '/api/speed') {
      const mode = request.headers['x-homefield-speed-mode']
      if (mode !== undefined && mode !== 'manual') {
        response.writeHead(400).end(JSON.stringify({ error: 'Invalid speed test mode.' }))
        return
      }
      try {
        response.end(JSON.stringify(await checkSpeed({ manual: mode === 'manual' })))
      } catch (error) {
        const scheduledError = error instanceof SpeedTestError
        if (!scheduledError || error.status !== 429) console.error('Internet speed test failed:', error)
        response.writeHead(scheduledError ? error.status : 500).end(JSON.stringify({
          error: error instanceof Error ? error.message : 'Internet speed test failed.',
          ...(scheduledError ? { nextCheckAt: error.nextCheckAt, nextManualCheckAt: error.nextManualCheckAt } : {}),
        }))
      }
      return
    }
    if (request.url === '/api/internet') {
      try {
        if (!internetCheck) {
          internetCheck = Promise.resolve().then(() => checkInternet()).finally(() => { internetCheck = null })
        }
        response.end(JSON.stringify(await internetCheck))
      } catch (error) {
        console.error('Internet connectivity check failed:', error)
        response.writeHead(500).end(JSON.stringify({ error: 'Internet connectivity check failed.' }))
      }
      return
    }
    if (scanning) {
      response.writeHead(409).end(JSON.stringify({ error: 'A scan is already in progress.' }))
      return
    }
    scanning = true
    try {
      response.end(JSON.stringify(await discoverDevices()))
    } catch (error) {
      console.error('Network discovery failed:', error)
      response.writeHead(500).end(JSON.stringify({ error: error instanceof Error ? error.message : 'Network discovery failed.' }))
    } finally {
      scanning = false
    }
  }
}

