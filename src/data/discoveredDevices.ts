export type DiscoveredDevice = {
  id: string
  ip: string
  mac: string | null
  status: 'Online' | 'Unknown' | 'Not seen'
  lastSeen: string | null
}

export type DiscoverySnapshot = {
  networkKey: string
  scannedAt: string
  devices: DiscoveredDevice[]
}

export type ScanResult = {
  networkKey: string
  scannedAt: string
  addresses: { ip: string; mac: string | null; responded: boolean }[]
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

export function parseScanResult(value: unknown): ScanResult {
  if (!isRecord(value) || typeof value.networkKey !== 'string' || value.networkKey.length === 0 ||
    !isDate(value.scannedAt) || !Array.isArray(value.addresses)) {
    throw new Error('The discovery service returned invalid scan results.')
  }
  const addresses: ScanResult['addresses'] = value.addresses.map((entry: unknown) => {
    if (!isRecord(entry) || !isIp(entry.ip) || !isMac(entry.mac) || typeof entry.responded !== 'boolean') {
      throw new Error('The discovery service returned an invalid device.')
    }
    return { ip: entry.ip, mac: entry.mac, responded: entry.responded }
  })
  const keys = new Set(addresses.map((entry) => entry.mac ?? entry.ip))
  if (addresses.length > 254 || keys.size !== addresses.length) {
    throw new Error('The discovery service returned duplicate or too many devices.')
  }
  return { networkKey: value.networkKey, scannedAt: value.scannedAt, addresses }
}

function parseSnapshot(value: unknown): DiscoverySnapshot {
  if (!isRecord(value) || typeof value.networkKey !== 'string' || value.networkKey.length === 0 ||
    !isDate(value.scannedAt) || !Array.isArray(value.devices)) {
    throw new Error('Saved network data has an invalid format.')
  }
  const devices: DiscoveredDevice[] = value.devices.map((entry: unknown) => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !isIp(entry.ip) || !isMac(entry.mac) ||
      (entry.status !== 'Online' && entry.status !== 'Unknown' && entry.status !== 'Not seen') ||
      (entry.lastSeen !== null && !isDate(entry.lastSeen))) {
      throw new Error('Saved network data contains an invalid device.')
    }
    return { id: entry.id, ip: entry.ip, mac: entry.mac, status: entry.status, lastSeen: entry.lastSeen }
  })
  return { networkKey: value.networkKey, scannedAt: value.scannedAt, devices }
}

export function mergeScan(previous: DiscoverySnapshot | null, scan: ScanResult): DiscoverySnapshot {
  const remaining = [...(previous?.networkKey === scan.networkKey ? previous.devices : [])]
  const devices: DiscoveredDevice[] = []
  for (const entry of scan.addresses) {
    const index = remaining.findIndex((device) =>
      (entry.mac !== null && device.mac === entry.mac) ||
      (device.ip === entry.ip && device.mac === null),
    )
    const old = index === -1 ? undefined : remaining.splice(index, 1)[0]
    devices.push({
      id: entry.mac ? `mac:${entry.mac}` : old?.id ?? `ip:${entry.ip}`,
      ip: entry.ip,
      mac: entry.mac ?? old?.mac ?? null,
      status: entry.responded ? 'Online' : 'Unknown',
      lastSeen: entry.responded ? scan.scannedAt : old?.lastSeen ?? null,
    })
  }
  return {
    networkKey: scan.networkKey,
    scannedAt: scan.scannedAt,
    devices: [...devices, ...remaining.map((device) => ({ ...device, status: 'Not seen' as const }))],
  }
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

export async function loadDiscovery(): Promise<DiscoverySnapshot | null> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('scans', 'readonly')
      const request = transaction.objectStore('scans').get('latest')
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

export async function saveDiscovery(snapshot: DiscoverySnapshot): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('scans', 'readwrite')
      transaction.objectStore('scans').put(snapshot, 'latest')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save network data.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving network data was aborted.'))
    })
  } finally {
    database.close()
  }
}
