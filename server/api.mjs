import { SpeedTestError } from './speed.mjs'

const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173'])

export function createDiscoveryHandler(discoverDevices, checkInternet, checkSpeed, checkKnownDevices, identifyCurrentNetwork) {
  let scanning = false
  let checkingDevices = false
  let internetCheck = null
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    const headers = {
      '/api/discover': 'x-homefield-scan',
      '/api/internet': 'x-homefield-internet',
      '/api/speed': 'x-homefield-speed',
      '/api/device-status': 'x-homefield-device-status',
      '/api/current-network': 'x-homefield-current-network',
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
    if (request.url === '/api/current-network') {
      try {
        const { networkKey, networkName, networkNameWarning } = await identifyCurrentNetwork()
        response.end(JSON.stringify({ networkKey, networkName, networkNameWarning }))
      } catch (error) {
        console.error('Current network detection failed:', error)
        response.writeHead(500).end(JSON.stringify({ error: error instanceof Error ? error.message : 'Current network detection failed.' }))
      }
      return
    }
    if (request.url === '/api/device-status') {
      let payload
      try {
        let body = ''
        for await (const chunk of request) {
          body += chunk
          if (body.length > 65536) throw new Error('Request is too large.')
        }
        payload = JSON.parse(body)
        if (!payload || typeof payload.networkKey !== 'string' || payload.networkKey.length === 0 || payload.networkKey.length > 512 ||
          !(payload.networkName === undefined || payload.networkName === null || (typeof payload.networkName === 'string' && payload.networkName.trim().length > 0 &&
            payload.networkName.length <= 128 && !/[\x00-\x1f\x7f]/.test(payload.networkName))) ||
          !Array.isArray(payload.devices) || payload.devices.length > 1024 ||
          payload.devices.some((device) => !device || typeof device.ip !== 'string' ||
            !/^(?:\d{1,3}\.){3}\d{1,3}$/.test(device.ip) ||
            !(device.mac === null || (typeof device.mac === 'string' && /^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(device.mac))))) {
          throw new Error('Invalid device status request.')
        }
      } catch (error) {
        response.writeHead(400).end(JSON.stringify({ error: error instanceof Error ? error.message : 'Invalid device status request.' }))
        return
      }
      if (checkingDevices) {
        response.writeHead(409).end(JSON.stringify({ error: 'A device status check is already in progress.' }))
        return
      }
      checkingDevices = true
      try {
        const result = payload.networkName === undefined
          ? await checkKnownDevices(payload.networkKey, payload.devices)
          : await checkKnownDevices(payload.networkKey, payload.devices, { expectedNetworkName: payload.networkName })
        response.end(JSON.stringify(result))
      } catch (error) {
        console.error('Device status check failed:', error)
        response.writeHead(500).end(JSON.stringify({ error: error instanceof Error ? error.message : 'Device status check failed.' }))
      } finally {
        checkingDevices = false
      }
      return
    }
    if (request.url === '/api/speed') {
      const mode = request.headers['x-homefield-speed-mode']
      if (mode !== undefined && mode !== 'manual') {
        response.writeHead(400).end(JSON.stringify({ error: 'Invalid speed test mode.' }))
        return
      }
      let expectedNetwork
      const networkHeader = request.headers['x-homefield-network']
      if (networkHeader !== undefined) {
        try {
          expectedNetwork = JSON.parse(decodeURIComponent(networkHeader))
          if (!Array.isArray(expectedNetwork) || expectedNetwork.length !== 2 ||
            typeof expectedNetwork[0] !== 'string' || expectedNetwork[0].length === 0 || expectedNetwork[0].length > 512 ||
            !(expectedNetwork[1] === null || typeof expectedNetwork[1] === 'string' && expectedNetwork[1].trim().length > 0 &&
              expectedNetwork[1].length <= 128 && !/[\x00-\x1f\x7f]/.test(expectedNetwork[1]))) {
            throw new Error('Invalid speed test network.')
          }
        } catch {
          response.writeHead(400).end(JSON.stringify({ error: 'Invalid speed test network.' }))
          return
        }
      }
      try {
        response.end(JSON.stringify(await checkSpeed({ manual: mode === 'manual', ...(expectedNetwork ? { expectedNetwork } : {}) })))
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

