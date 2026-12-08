export type DeviceAssignments = Record<string, string | null>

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

export async function loadDeviceAssignments(networkKey: string): Promise<DeviceAssignments> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readonly')
      const request = transaction.objectStore(objectStoreName).get(`actual:${networkKey}`)
      request.onsuccess = () => {
        try {
          resolve(validateAssignments(request.result))
        } catch (error) {
          reject(error)
        }
      }
      request.onerror = () => reject(request.error ?? new Error('Could not read saved assignments.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Reading saved assignments was aborted.'))
    })
  } finally {
    database.close()
  }
}

export async function saveDeviceAssignments(networkKey: string, assignments: DeviceAssignments): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readwrite')
      transaction.objectStore(objectStoreName).put(assignments, `actual:${networkKey}`)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save assignments.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving assignments was aborted.'))
    })
  } finally {
    database.close()
  }
}
