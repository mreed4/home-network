import { useEffect, useRef, useState } from 'react'
import { loadDeviceAssignments, saveDeviceAssignments } from '../data/deviceAssignments'
import type { DeviceAssignments } from '../data/deviceAssignments'

type AssignmentState = {
  key: string | null
  assignments: DeviceAssignments
  ready: boolean
  error: string | null
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected IndexedDB error occurred.'
}

function useDeviceAssignments(networkKey: string | null) {
  const [state, setState] = useState<AssignmentState>({ key: null, assignments: {}, ready: false, error: null })
  const latest = useRef<{ key: string; assignments: DeviceAssignments } | null>(null)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())
  const writeVersions = useRef(new Map<string, number>())
  const failedWrites = useRef(new Map<string, DeviceAssignments>())
  const [writeErrors, setWriteErrors] = useState<Map<string, string>>(() => new Map())

  useEffect(() => {
    let active = true
    latest.current = null
    setState({ key: networkKey, assignments: {}, ready: false, error: null })
    if (networkKey !== null) {
      writeQueue.current.then(() => loadDeviceAssignments(networkKey))
        .then((assignments) => {
          if (!active) return
          const current = failedWrites.current.get(networkKey) ?? assignments
          latest.current = { key: networkKey, assignments: current }
          setState({ key: networkKey, assignments: current, ready: true, error: null })
        })
        .catch((error: unknown) => {
          if (active) setState({ key: networkKey, assignments: {}, ready: false, error: `Could not load saved assignments: ${message(error)}` })
        })
    }
    return () => { active = false }
  }, [networkKey])

  function queueSave(key: string, assignments: DeviceAssignments) {
    const version = (writeVersions.current.get(key) ?? 0) + 1
    writeVersions.current.set(key, version)
    writeQueue.current = writeQueue.current.then(async () => {
      try {
        await saveDeviceAssignments(key, assignments)
        if (writeVersions.current.get(key) === version) {
          failedWrites.current.delete(key)
          setWriteErrors((current) => {
            const next = new Map(current)
            next.delete(key)
            return next
          })
        }
      } catch (error) {
        if (writeVersions.current.get(key) === version) {
          failedWrites.current.set(key, assignments)
          setWriteErrors((current) => new Map(current).set(key, `Could not save assignments for network ${key}: ${message(error)}`))
        }
      }
    })
  }

  function assignDevice(deviceId: string, personId: string | null) {
    if (!networkKey || latest.current?.key !== networkKey || !state.ready) {
      throw new Error('Device assignments are not ready.')
    }
    const assignments = { ...latest.current.assignments, [deviceId]: personId }
    latest.current = { key: networkKey, assignments }
    if (failedWrites.current.has(networkKey)) failedWrites.current.set(networkKey, assignments)
    setState({ key: networkKey, assignments, ready: true, error: null })
    queueSave(networkKey, assignments)
  }

  function retryAssignments() {
    for (const [key, assignments] of failedWrites.current) {
      if (key !== networkKey || (state.key === key && state.ready)) queueSave(key, assignments)
    }
  }

  return {
    assignments: state.key === networkKey ? state.assignments : {},
    canAssign: networkKey !== null && state.key === networkKey && state.ready,
    storageError: [...writeErrors.values(), state.key === networkKey ? state.error : null].filter(Boolean).join(' ') || null,
    canRetryAssignments: [...writeErrors.keys()].some((key) => key !== networkKey || (state.key === key && state.ready)),
    retryAssignments,
    assignDevice,
  }
}

export default useDeviceAssignments
