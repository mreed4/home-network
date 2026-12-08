import { useEffect, useState } from 'react'
import { loadDeviceAssignments, saveDeviceAssignments } from '../data/deviceAssignments'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { devices } from '../data/devices'
import { people } from '../data/people'

const defaultAssignments = devices.reduce<DeviceAssignments>((assignments, device) => {
  assignments[device.id] = device.personId
  return assignments
}, {})

const validPersonIds = new Set(people.map((person) => person.id))

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected IndexedDB error occurred.'
}

function useDeviceAssignments() {
  const [assignments, setAssignments] = useState<DeviceAssignments>(defaultAssignments)
  const [isLoaded, setIsLoaded] = useState(false)
  const [storageError, setStorageError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true
    loadDeviceAssignments(defaultAssignments, validPersonIds)
      .then((savedAssignments) => {
        if (!isActive) return
        setAssignments(savedAssignments)
        setIsLoaded(true)
      })
      .catch((error: unknown) => {
        if (!isActive) return
        setStorageError(`Could not load saved assignments: ${errorMessage(error)}`)
        setIsLoaded(true)
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    if (!isLoaded) return
    let isActive = true
    saveDeviceAssignments(assignments)
      .then(() => {
        if (isActive) setStorageError(null)
      })
      .catch((error: unknown) => {
        if (isActive) setStorageError(`Could not save assignments: ${errorMessage(error)}`)
      })

    return () => {
      isActive = false
    }
  }, [assignments, isLoaded])

  return { assignments, setAssignments, storageError }
}

export default useDeviceAssignments
