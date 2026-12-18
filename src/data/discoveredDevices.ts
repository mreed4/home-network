export type DiscoveredDevice = {
  id: string
  ip: string
  mac: string | null
  hostname: string | null
  status: 'Online' | 'Unknown' | 'Not seen'
  lastSeen: string | null
  isNew: boolean
}

export type DiscoverySnapshot = {
  networkKey: string
  networkName?: string | null
  networkNameWarning?: string | null
  scannedAt: string
  nameLookupWarning: string | null
  devices: DiscoveredDevice[]
}

export type ScanResult = {
  networkKey: string
  networkName?: string | null
  networkNameWarning?: string | null
  scannedAt: string
  nameLookupWarning: string | null
  addresses: { ip: string; mac: string | null; responded: boolean; hostname: string | null }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function isIp(value: unknown): value is string {
  return typeof value === 'string' && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) &&
    value.split('.').every((part) => Number(part) <= 255)
}

function isMac(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && /^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(value))
}

function isOptionalText(value: unknown, maxLength: number): value is string | null | undefined {
  return value === undefined || value === null ||
    (typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength && !/[\x00-\x1f\x7f]/.test(value))
}

export function parseScanResult(value: unknown): ScanResult {
  if (!isRecord(value) || typeof value.networkKey !== 'string' || value.networkKey.length === 0 ||
    !isOptionalText(value.networkName, 128) || !isOptionalText(value.networkNameWarning, 2000) ||
    !isDate(value.scannedAt) || !isOptionalText(value.nameLookupWarning, 500) || !Array.isArray(value.addresses)) {
    throw new Error('The discovery service returned invalid scan results.')
  }
  const addresses: ScanResult['addresses'] = value.addresses.map((entry: unknown) => {
    if (!isRecord(entry) || !isIp(entry.ip) || !isMac(entry.mac) || typeof entry.responded !== 'boolean' ||
      !isOptionalText(entry.hostname, 253)) {
      throw new Error('The discovery service returned an invalid device.')
    }
    return { ip: entry.ip, mac: entry.mac, responded: entry.responded, hostname: entry.hostname ?? null }
  })
  const keys = new Set(addresses.map((entry) => entry.mac ?? entry.ip))
  if (addresses.length > 254 || keys.size !== addresses.length) {
    throw new Error('The discovery service returned duplicate or too many devices.')
  }
  return { networkKey: value.networkKey, networkName: value.networkName ?? null, networkNameWarning: value.networkNameWarning ?? null, scannedAt: value.scannedAt, nameLookupWarning: value.nameLookupWarning ?? null, addresses }
}

function parseSnapshot(value: unknown): DiscoverySnapshot {
  if (!isRecord(value) || typeof value.networkKey !== 'string' || value.networkKey.length === 0 ||
    !isOptionalText(value.networkName, 128) || !isOptionalText(value.networkNameWarning, 2000) ||
    !isDate(value.scannedAt) || !isOptionalText(value.nameLookupWarning, 500) || !Array.isArray(value.devices)) {
    throw new Error('Saved network data has an invalid format.')
  }
  const devices: DiscoveredDevice[] = value.devices.map((entry: unknown) => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !isIp(entry.ip) || !isMac(entry.mac) ||
      !isOptionalText(entry.hostname, 253) ||
      (entry.status !== 'Online' && entry.status !== 'Unknown' && entry.status !== 'Not seen') ||
      (entry.lastSeen !== null && !isDate(entry.lastSeen)) ||
      (entry.isNew !== undefined && typeof entry.isNew !== 'boolean')) {
      throw new Error('Saved network data contains an invalid device.')
    }
    return { id: entry.id, ip: entry.ip, mac: entry.mac, hostname: entry.hostname ?? null, status: entry.status, lastSeen: entry.lastSeen, isNew: entry.isNew ?? false }
  })
  return { networkKey: value.networkKey, networkName: value.networkName ?? null, networkNameWarning: value.networkNameWarning ?? null, scannedAt: value.scannedAt, nameLookupWarning: value.nameLookupWarning ?? null, devices }
}

export function mergeScan(previous: DiscoverySnapshot | null, scan: ScanResult): DiscoverySnapshot {
  const remaining = [...(previous?.networkKey === scan.networkKey ? previous.devices : [])]
  const devices: DiscoveredDevice[] = []
  const usedIds = new Set(remaining.map((device) => device.id))
  for (const entry of scan.addresses) {
    const index = remaining.findIndex((device) =>
      (entry.mac !== null && device.mac === entry.mac) ||
      (device.ip === entry.ip && device.mac === null),
    )
    const old = index === -1 ? undefined : remaining.splice(index, 1)[0]
    let id = old?.id ?? (entry.mac ? `mac:${entry.mac}` : `ip:${entry.ip}`)
    if (!old) {
      const base = id
      let suffix = 2
      while (usedIds.has(id)) id = `${base}:${suffix++}`
    }
    usedIds.add(id)
    devices.push({
      id,
      ip: entry.ip,
      mac: entry.mac ?? old?.mac ?? null,
      hostname: entry.hostname ?? old?.hostname ?? null,
      status: entry.responded ? 'Online' : 'Unknown',
      lastSeen: entry.responded ? scan.scannedAt : old?.lastSeen ?? null,
      isNew: !old,
    })
  }
  return {
    networkKey: scan.networkKey,
    networkName: scan.networkName ?? null,
    networkNameWarning: scan.networkNameWarning ?? null,
    scannedAt: scan.scannedAt,
    nameLookupWarning: scan.nameLookupWarning,
    devices: [...devices, ...remaining.map((device) => ({ ...device, status: 'Not seen' as const, isNew: false }))],
  }
}

export function mergeDeviceStatus(snapshot: DiscoverySnapshot, value: unknown): DiscoverySnapshot {
  if (!isRecord(value) || typeof value.networkKey !== 'string' || !isDate(value.checkedAt) ||
    !Array.isArray(value.devices)) {
    throw new Error('The discovery service returned invalid device status results.')
  }
  if (value.networkKey !== snapshot.networkKey) {
    throw new Error('The current network differs from the last scanned network. Detect devices to update it.')
  }
  if (value.devices.length !== snapshot.devices.length) {
    throw new Error('The discovery service returned incomplete device status results.')
  }
  const checkedAt = value.checkedAt
  const results: unknown[] = value.devices
  const devices = snapshot.devices.map((device, index) => {
    const result = results[index]
    if (!isRecord(result) || result.ip !== device.ip || result.mac !== device.mac || typeof result.responded !== 'boolean') {
      throw new Error('The discovery service returned invalid device status results.')
    }
    return {
      ...device,
      status: result.responded ? 'Online' as const : device.status === 'Not seen' ? 'Not seen' as const : 'Unknown' as const,
      lastSeen: result.responded ? checkedAt : device.lastSeen,
    }
  })
  return { ...snapshot, devices }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('homefield-discovery', 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore('scans')
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
    request.onerror = () => reject(request.error ?? new Error('Could not open discovery storage.'))
    request.onblocked = () => {
      blocked = true
      reject(new Error('Opening discovery storage was blocked.'))
    }
  })
}

async function loadSnapshot(key: string): Promise<DiscoverySnapshot | null> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('scans', 'readonly')
      const request = transaction.objectStore('scans').get(key)
      request.onsuccess = () => {
        try {
          resolve(request.result === undefined ? null : parseSnapshot(request.result))
        } catch (error) {
          reject(error)
        }
      }
      request.onerror = () => reject(request.error ?? new Error('Could not read saved network data.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Reading network data was aborted.'))
    })
  } finally {
    database.close()
  }
}

export function loadDiscovery(): Promise<DiscoverySnapshot | null> {
  return loadSnapshot('latest')
}

export async function loadDiscoveryForNetwork(networkKey: string): Promise<DiscoverySnapshot | null> {
  const saved = await loadSnapshot(`network:${networkKey}`)
  const latest = saved ? null : await loadDiscovery()
  const snapshot = saved ?? (latest?.networkKey === networkKey ? latest : null)
  if (snapshot && snapshot.networkKey !== networkKey) {
    throw new Error('Saved network data belongs to a different network.')
  }
  return snapshot
}

export async function loadDiscoveryNetworks(): Promise<DiscoverySnapshot[]> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('scans', 'readonly')
      const request = transaction.objectStore('scans').getAll()
      request.onsuccess = () => {
        try {
          const snapshots = request.result.map(parseSnapshot)
          resolve([...new Map(snapshots.map((snapshot) => [snapshot.networkKey, snapshot])).values()])
        } catch (error) {
          reject(error)
        }
      }
      request.onerror = () => reject(request.error ?? new Error('Could not read saved networks.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Reading saved networks was aborted.'))
    })
  } finally {
    database.close()
  }
}

export async function saveDiscovery(snapshot: DiscoverySnapshot, previous: DiscoverySnapshot | null = null): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('scans', 'readwrite')
      const store = transaction.objectStore('scans')
      if (previous && previous.networkKey !== snapshot.networkKey) {
        store.put(previous, `network:${previous.networkKey}`)
      }
      store.put(snapshot, `network:${snapshot.networkKey}`)
      store.put(snapshot, 'latest')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save network data.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving network data was aborted.'))
    })
  } finally {
    database.close()
  }
}
