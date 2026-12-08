const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173'])

export function createDiscoveryHandler(discoverDevices) {
  let scanning = false
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    if (request.method !== 'POST' || request.url !== '/api/discover') {
      response.writeHead(404).end(JSON.stringify({ error: 'Not found.' }))
      return
    }
    if (!allowedOrigins.has(request.headers.origin) || request.headers['x-homefield-scan'] !== '1') {
      response.writeHead(403).end(JSON.stringify({ error: 'This request is not allowed.' }))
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
