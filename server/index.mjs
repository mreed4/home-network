import { createServer } from 'node:http'
import { createDiscoveryHandler } from './api.mjs'
import { discoverDevices } from './discovery.mjs'
import { checkInternet } from './internet.mjs'

const server = createServer(createDiscoveryHandler(discoverDevices, checkInternet))

server.listen(4319, '127.0.0.1', () => {
  console.log('Homefield discovery service listening on 127.0.0.1:4319')
})
