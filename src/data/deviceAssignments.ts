export type DeviceAssignments = Record<string, string | null>

const databaseName = 'homefield'
const objectStoreName = 'device-assignments'
const assignmentsKey = 'current'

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
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open the database.'))
    request.onblocked = () => reject(new Error('Opening the database was blocked.'))
  })
}

function validateAssignments(
  value: unknown,
  defaults: DeviceAssignments,
  validPersonIds: ReadonlySet<string>,
): DeviceAssignments {
  if (value === undefined) return { ...defaults }
  if (!isRecord(value)) throw new Error('Saved assignments have an invalid format.')

  const assignments = { ...defaults }
  for (const [deviceId, personId] of Object.entries(value)) {
    if (!Object.prototype.hasOwnProperty.call(defaults, deviceId)) continue
    if (personId !== null && (typeof personId !== 'string' || !validPersonIds.has(personId))) {
      throw new Error(`Saved assignment for ${deviceId} refers to an unknown person.`)
    }
    assignments[deviceId] = personId
  }
  return assignments
}

export async function loadDeviceAssignments(
  defaults: DeviceAssignments,
  validPersonIds: ReadonlySet<string>,
): Promise<DeviceAssignments> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readonly')
      const request = transaction.objectStore(objectStoreName).get(assignmentsKey)
      request.onsuccess = () => {
        try {
          resolve(validateAssignments(request.result, defaults, validPersonIds))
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

export async function saveDeviceAssignments(assignments: DeviceAssignments): Promise<void> {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(objectStoreName, 'readwrite')
      transaction.objectStore(objectStoreName).put(assignments, assignmentsKey)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save assignments.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Saving assignments was aborted.'))
    })
  } finally {
    database.close()
  }
}
