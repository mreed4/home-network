import { isDeviceCategory } from './devices'
import type { DeviceCategory } from './devices'
import { dummyAssignments } from './dummyNetwork'

export type DeviceAssignments = Record<string, string | null>
export type DeviceCategories = Record<string, DeviceCategory>
export type DeviceNames = Record<string, string | null>

const databaseName = 'homefield'
const objectStoreName = 'device-assignments'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest
    try {
      request = indexedDB.open(databaseName, 1)
    } catch (error) {
      reject(error)
      return
    }

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(objectStoreName)) {
        request.result.createObjectStore(objectStoreName)
      }
    }
    let blocked = false
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
    request.onerror = () => reject(request.error ?? new Error('Could not open the database.'))
    request.onblocked = () => {
      blocked = true
      reject(new Error('Opening the database was blocked.'))
    }
  })
}

function validateAssignments(value: unknown): DeviceAssignments {
  if (value === undefined) return {}
  if (!isRecord(value)) throw new Error('Saved assignments have an invalid format.')

  const entries: [string, string | null][] = []
  for (const [deviceId, personId] of Object.entries(value)) {
    if (!deviceId || (personId !== null && (typeof personId !== 'string' || !personId))) {
      throw new Error('Saved assignments contain an invalid entry.')
    }
    entries.push([deviceId, personId])
  }
  return Object.fromEntries(entries)
}

async function loadSetting<T>(key: string, label: string, validate: (value: unknown) => T): Promise<T> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readonly')
      const request = transaction.objectStore(objectStoreName).get(key)
      request.onsuccess = () => {
        try {
          resolve(validate(request.result))
        } catch (error) {
          reject(error)
        }
      }
      request.onerror = () => reject(request.error ?? new Error(`Could not read saved ${label}.`))
      transaction.onabort = () => reject(transaction.error ?? new Error(`Reading saved ${label} was aborted.`))
    })
  } finally {
    database.close()
  }
}

async function saveSetting(key: string, label: string, values: DeviceAssignments): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readwrite')
      transaction.objectStore(objectStoreName).put(values, key)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error(`Could not save ${label}.`))
      transaction.onabort = () => reject(transaction.error ?? new Error(`Saving ${label} was aborted.`))
    })
  } finally {
    database.close()
  }
}

export function loadDeviceAssignments(networkKey: string): Promise<DeviceAssignments> {
  return loadSetting(`actual:${networkKey}`, 'assignments', validateAssignments)
}

export function saveDeviceAssignments(networkKey: string, assignments: DeviceAssignments): Promise<void> {
  return saveSetting(`actual:${networkKey}`, 'assignments', assignments)
}

export async function loadDummyAssignments(): Promise<DeviceAssignments> {
  const saved = await loadSetting('current', 'assignments', validateAssignments)
  return { ...dummyAssignments, ...saved }
}

export function saveDummyAssignments(_networkKey: string, assignments: DeviceAssignments): Promise<void> {
  return saveSetting('current', 'assignments', assignments)
}

function validateCategories(value: unknown): DeviceCategories {
  if (value === undefined) return {}
  if (!isRecord(value)) throw new Error('Saved device types have an invalid format.')
  const entries: [string, DeviceCategory][] = []
  for (const [deviceId, category] of Object.entries(value)) {
    if (!deviceId || !isDeviceCategory(category)) throw new Error('Saved device types contain an invalid entry.')
    entries.push([deviceId, category])
  }
  return Object.fromEntries(entries)
}

export function loadDeviceCategories(networkKey: string): Promise<DeviceCategories> {
  return loadSetting(`categories:${networkKey}`, 'device types', validateCategories)
}

export function saveDeviceCategories(networkKey: string, categories: DeviceCategories): Promise<void> {
  return saveSetting(`categories:${networkKey}`, 'device types', categories)
}

export function loadDummyCategories(): Promise<DeviceCategories> {
  return loadSetting('dummy:categories', 'device types', validateCategories)
}

export function saveDummyCategories(_networkKey: string, categories: DeviceCategories): Promise<void> {
  return saveSetting('dummy:categories', 'device types', categories)
}

function validateNames(value: unknown): DeviceNames {
  if (value === undefined) return {}
  if (!isRecord(value)) throw new Error('Saved device names have an invalid format.')
  const entries: [string, string | null][] = []
  for (const [deviceId, name] of Object.entries(value)) {
    if (!deviceId || (name !== null && (typeof name !== 'string' || name.trim() !== name ||
      name.length === 0 || name.length > 80 || /[\x00-\x1f\x7f]/.test(name)))) {
      throw new Error('Saved device names contain an invalid entry.')
    }
    entries.push([deviceId, name])
  }
  return Object.fromEntries(entries)
}

export function loadDeviceNames(networkKey: string): Promise<DeviceNames> {
  return loadSetting(`names:${networkKey}`, 'device names', validateNames)
}

export function saveDeviceNames(networkKey: string, names: DeviceNames): Promise<void> {
  return saveSetting(`names:${networkKey}`, 'device names', names)
}

export function loadDummyNames(): Promise<DeviceNames> {
  return loadSetting('dummy:names', 'device names', validateNames)
}

export function saveDummyNames(_networkKey: string, names: DeviceNames): Promise<void> {
  return saveSetting('dummy:names', 'device names', names)
}
