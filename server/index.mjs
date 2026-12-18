import { createServer } from 'node:http'
import { createDiscoveryHandler } from './api.mjs'
import { checkKnownDevices, discoverDevices, identifyCurrentNetwork } from './discovery.mjs'
import { checkInternet } from './internet.mjs'
import { createSpeedChecker, measureSpeed } from './speed.mjs'

const server = createServer(createDiscoveryHandler(discoverDevices, checkInternet, createSpeedChecker(measureSpeed, Date.now, identifyCurrentNetwork), checkKnownDevices, identifyCurrentNetwork))

server.listen(4319, '127.0.0.1', () => {
  console.log('Discovery service listening on 127.0.0.1:4319')
})
