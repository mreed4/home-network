import { execFile } from 'node:child_process'
import { createSocket } from 'node:dgram'
import { getServers } from 'node:dns'
import { Resolver } from 'node:dns/promises'
import { hostname, networkInterfaces, platform } from 'node:os'
import { promisify } from 'node:util'
import { readNetworkName } from './networkName.mjs'
import { resolveMdnsHostname } from './mdns.mjs'

const execFileAsync = promisify(execFile)
const maxHosts = 254

function ipv4Number(address) {
  const parts = address.split('.')
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) {
    throw new Error(`Invalid IPv4 address: ${address}`)
  }
  return parts.reduce((value, part) => (value * 256) + Number(part), 0)
}

function ipv4Address(value) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.')
}

function rangeForInterface(address, cidr) {
  const match = /^(\d{1,2})$/.exec(cidr)
  const prefix = match ? Number(match[1]) : -1
  if (prefix < 0 || prefix > 32) throw new Error('The current network has an invalid IPv4 prefix.')

  const ip = ipv4Number(address)
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = (ip & mask) >>> 0
  const broadcast = (network | (~mask >>> 0)) >>> 0
  const first = prefix >= 31 ? network : network + 1
  const last = prefix >= 31 ? broadcast : broadcast - 1
  return { first, last, count: last - first + 1 }
}

export function hostsForInterface(address, cidr) {
  const { first, count } = rangeForInterface(address, cidr)
  if (count > maxHosts) {
    throw new Error(`The current network has ${count} addresses; scans are limited to ${maxHosts}.`)
  }
  return Array.from({ length: count }, (_, index) => ipv4Address(first + index))
}

async function routedAddress() {
  return new Promise((resolve, reject) => {
    const socket = createSocket('udp4')
    socket.once('error', (error) => {
      socket.close()
      reject(error)
    })
    // Connecting a UDP socket selects a route without sending a packet.
    socket.connect(9, '192.0.2.1', () => {
      const { address } = socket.address()
      socket.close()
      resolve(address)
    })
  })
}

export async function currentInterface() {
  const address = await routedAddress()
  for (const [name, entries] of Object.entries(networkInterfaces())) {
    const entry = entries?.find((item) => item.family === 'IPv4' && !item.internal && item.address === address)
    if (entry?.cidr) {
      const prefix = entry.cidr.split('/')[1]
      return { name, address, prefix, mac: normalizeMac(entry.mac) }
    }
  }
  throw new Error('Could not determine the current IPv4 network interface.')
}

export async function identifyCurrentNetwork({
  getInterface = currentInterface,
  getNetworkName = readNetworkName,
  system = platform(),
} = {}) {
  if (!['win32', 'darwin', 'linux'].includes(system)) throw new Error('This operating system is not supported.')
  const current = await getInterface()
  const { first } = rangeForInterface(current.address, current.prefix)
  let networkName = null
  let networkNameWarning = null
  try {
    networkName = await getNetworkName(system, current)
  } catch (error) {
    const detail = error?.killed ? 'The operating system lookup timed out.' : error instanceof Error ? error.message : String(error)
    networkNameWarning = `Could not detect the network name: ${detail}`.replace(/[\x00-\x1f\x7f]+/g, ' ').slice(0, 2000)
    console.warn(networkNameWarning)
  }
  return { current, networkKey: `${current.name}|${ipv4Address(first)}/${current.prefix}`, networkName, networkNameWarning }
}

function normalizeMac(value) {
  if (typeof value !== 'string') return null
  const parts = value.toLowerCase().split(/[:-]/)
  if (parts.length !== 6 || parts.some((part) => !/^[0-9a-f]{1,2}$/.test(part))) return null
  const mac = parts.map((part) => part.padStart(2, '0')).join(':')
  if (mac === '00:00:00:00:00:00' || (parseInt(parts[0], 16) & 1) !== 0) return null
  return mac
}

export function parseNeighbors(output, allowedAddresses, system, current) {
  const allowed = new Set(allowedAddresses)
  const neighbors = new Map()
  let currentWindowsInterface = false
  for (const line of output.split(/\r?\n/)) {
    const address = line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/)?.[0]
    if (system === 'win32' && address && /---/.test(line)) {
      currentWindowsInterface = address === current.address
      continue
    }
    if (system === 'win32' && !currentWindowsInterface) continue
    if (system === 'darwin' && !line.includes(` on ${current.name} `)) continue
    const rawMac = line.match(/\b[0-9a-f]{1,2}(?:[:-][0-9a-f]{1,2}){5}\b/i)?.[0]
    const mac = normalizeMac(rawMac)
    if (address && mac && allowed.has(address)) neighbors.set(address, mac)
  }
  return neighbors
}

export async function readNeighbors(system, hosts, current, execute = execFileAsync) {
  const command = system === 'linux' ? 'ip' : 'arp'
  const args = system === 'linux' ? ['neigh', 'show', 'dev', current.name] : ['-a']
  try {
    const { stdout, stderr } = await execute(command, args, { timeout: 5000, windowsHide: true })
    if (stderr.trim()) throw new Error(stderr.trim())
    return parseNeighbors(stdout, hosts, system, current)
  } catch (error) {
    throw new Error(`Could not read the neighbor table using ${command}: ${error.message}`)
  }
}

async function ping(address, system) {
  const args = system === 'win32'
    ? ['-n', '1', '-w', '1000', address]
    : system === 'darwin'
      ? ['-n', '-c', '1', '-W', '1000', address]
      : ['-n', '-c', '1', '-W', '1', address]
  try {
    const { stdout } = await execFileAsync('ping', args, { timeout: 4000, windowsHide: true })
    return /\bttl[=\s:]+\d+/i.test(stdout)
  } catch (error) {
    if (error.code === 1 && !error.killed) return false
    throw new Error(`Could not run ping: ${error.message}`)
  }
}

export async function checkKnownDevices(networkKey, devices, {
  getInterface = currentInterface,
  getNetworkName = readNetworkName,
  expectedNetworkName,
  probe = ping,
  getNeighbors = readNeighbors,
  system = platform(),
  now = () => new Date(),
} = {}) {
  if (!['win32', 'darwin', 'linux'].includes(system)) throw new Error('This operating system is not supported.')
  const current = await getInterface()
  const hosts = hostsForInterface(current.address, current.prefix)
  const currentKey = `${current.name}|${hosts[0]}/${current.prefix}`
  if (networkKey !== currentKey) return { networkKey: currentKey, checkedAt: now().toISOString(), devices: [] }
  if (expectedNetworkName !== undefined) {
    if (expectedNetworkName === null) throw new Error('The current network name is unavailable; device checks are paused.')
    if (await getNetworkName(system, current) !== expectedNetworkName) {
      throw new Error('The current network differs from the selected network.')
    }
  }

  const allowed = new Set(hosts)
  if (devices.some((device) => !allowed.has(device.ip))) throw new Error('A saved device is outside the current network.')
  const replies = new Set()
  const addresses = [...new Set(devices.map((device) => device.ip))]
  let next = 0
  await Promise.all(Array.from({ length: Math.min(20, addresses.length) }, async () => {
    while (next < addresses.length) {
      const ip = addresses[next++]
      if (ip === current.address || await probe(ip, system)) replies.add(ip)
    }
  }))
  const neighbors = await getNeighbors(system, hosts, current)
  if (current.mac) neighbors.set(current.address, current.mac)
  if (expectedNetworkName !== undefined) {
    const confirmed = await identifyCurrentNetwork({ getInterface, getNetworkName, system })
    if (confirmed.networkKey !== currentKey || confirmed.networkName !== expectedNetworkName) {
      throw new Error('The current network changed during the device check.')
    }
  }
  return {
    networkKey: currentKey,
    checkedAt: now().toISOString(),
    devices: devices.map(({ ip, mac }) => ({
      ip, mac, responded: replies.has(ip) && (mac === null || neighbors.get(ip) === mac),
    })),
  }
}

export async function resolveHostname(address, servers, createResolver = () => new Resolver({ timeout: 1500, tries: 1 })) {
  const resolver = createResolver()
  resolver.setServers(servers)
  let names
  try {
    names = await resolver.reverse(address)
  } catch (error) {
    if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') return null
    throw error
  }
  return names
    .map((name) => name.replace(/\.$/, '').trim())
    .find((name) => name.length > 0 && name.length <= 253 && !/[\x00-\x1f\x7f]/.test(name)) ?? null
}

export async function discoverDevices({
  getInterface = currentInterface,
  probe = ping,
  getNeighbors = readNeighbors,
  getDnsServers = getServers,
  lookupHostname = resolveHostname,
  lookupMdnsHostname = resolveMdnsHostname,
  getLocalHostname = hostname,
  getNetworkName = readNetworkName,
  system = platform(),
  now = () => new Date(),
} = {}) {
  const { current, networkKey, networkName, networkNameWarning } = await identifyCurrentNetwork({ getInterface, getNetworkName, system })
  const hosts = hostsForInterface(current.address, current.prefix)
  const replies = new Set([current.address])
  let next = 0
  let probeError
  await Promise.all(Array.from({ length: Math.min(20, hosts.length) }, async () => {
    while (next < hosts.length && !probeError) {
      const address = hosts[next++]
      try {
        if (address !== current.address && await probe(address, system)) replies.add(address)
      } catch (error) {
        probeError = error
      }
    }
  }))
  if (probeError) throw probeError

  const neighbors = await getNeighbors(system, hosts, current)
  if (current.mac) neighbors.set(current.address, current.mac)
  const found = new Map()
  for (const ip of hosts) {
    const mac = neighbors.get(ip) ?? null
    const responded = replies.has(ip)
    if (!responded && !mac) continue
    const key = mac ?? ip
    if (!found.has(key) || responded) found.set(key, { ip, mac, responded })
  }

  const addresses = [...found.values()]
  const localDnsServers = getDnsServers().filter((server) => hosts.includes(server))
  let nameLookupWarning = null
  let nextName = 0
  let dnsFailed = false
  let mdnsFailed = false
  await Promise.all(Array.from({ length: Math.min(20, addresses.length) }, async () => {
    while (nextName < addresses.length) {
      const device = addresses[nextName++]
      if (device.ip === current.address) {
        const localName = getLocalHostname().trim()
        if (localName.length > 0 && localName.length <= 253 && !/[\x00-\x1f\x7f]/.test(localName)) device.hostname = localName
      }
      if (!device.hostname && localDnsServers.length > 0) {
        try {
          device.hostname = await lookupHostname(device.ip, localDnsServers)
        } catch (error) {
          dnsFailed = true
          console.warn('Device name lookup failed:', error instanceof Error ? error.message : String(error))
        }
      }
      if (!device.hostname && device.ip !== current.address) {
        try {
          device.hostname = await lookupMdnsHostname(device.ip, current.address)
        } catch (error) {
          mdnsFailed = true
          console.warn('Local mDNS lookup failed:', error instanceof Error ? error.message : String(error))
        }
      }
    }
  }))
  const unnamed = addresses.some((device) => !device.hostname)
  if (dnsFailed || mdnsFailed) {
    nameLookupWarning = 'Some device name lookups failed. Check the local DNS server and network settings.'
  } else if (unnamed && localDnsServers.length === 0) {
    nameLookupWarning = 'No local DNS server is configured. Some devices did not provide a name through mDNS.'
  }

  const confirmed = await identifyCurrentNetwork({ getInterface, getNetworkName, system })
  if (confirmed.networkKey !== networkKey || confirmed.networkName !== networkName) {
    throw new Error('The current network changed during the scan.')
  }
  return {
    networkKey,
    networkName,
    networkNameWarning,
    scannedAt: now().toISOString(),
    nameLookupWarning,
    addresses: addresses.map((device) => ({ ...device, hostname: device.hostname ?? null })),
  }
}
