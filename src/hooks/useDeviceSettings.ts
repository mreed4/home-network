import { useEffect, useRef, useState } from 'react'

type SettingState<T> = {
  key: string | null
  values: Record<string, T>
  ready: boolean
  error: string | null
}

type SettingStorage<T> = {
  label: string
  load: (networkKey: string) => Promise<Record<string, T>>
  save: (networkKey: string, values: Record<string, T>) => Promise<void>
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected IndexedDB error occurred.'
}

function useDeviceSettings<T>(networkKey: string | null, storage: SettingStorage<T>) {
  const [state, setState] = useState<SettingState<T>>({ key: null, values: {}, ready: false, error: null })
  const latest = useRef<{ key: string; values: Record<string, T> } | null>(null)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())
  const writeVersions = useRef(new Map<string, number>())
  const failedWrites = useRef(new Map<string, Record<string, T>>())
  const [writeErrors, setWriteErrors] = useState<Map<string, string>>(() => new Map())

  useEffect(() => {
    let active = true
    latest.current = null
    setState({ key: networkKey, values: {}, ready: false, error: null })
    if (networkKey !== null) {
      writeQueue.current.then(() => storage.load(networkKey))
        .then((values) => {
          if (!active) return
          const current = failedWrites.current.get(networkKey) ?? values
          latest.current = { key: networkKey, values: current }
          setState({ key: networkKey, values: current, ready: true, error: null })
        })
        .catch((error: unknown) => {
          if (active) setState({ key: networkKey, values: {}, ready: false, error: `Could not load saved ${storage.label}: ${message(error)}` })
        })
    }
    return () => { active = false }
  }, [networkKey, storage])

  function queueSave(key: string, values: Record<string, T>) {
    const version = (writeVersions.current.get(key) ?? 0) + 1
    writeVersions.current.set(key, version)
    writeQueue.current = writeQueue.current.then(async () => {
      try {
        await storage.save(key, values)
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
          failedWrites.current.set(key, values)
          setWriteErrors((current) => new Map(current).set(key, `Could not save ${storage.label} for network ${key}: ${message(error)}`))
        }
      }
    })
  }

  function setDeviceValue(deviceId: string, value: T) {
    if (!networkKey || latest.current?.key !== networkKey || !state.ready) {
      throw new Error(`Saved ${storage.label} are not ready.`)
    }
    const values = { ...latest.current.values, [deviceId]: value }
    latest.current = { key: networkKey, values }
    if (failedWrites.current.has(networkKey)) failedWrites.current.set(networkKey, values)
    setState({ key: networkKey, values, ready: true, error: null })
    queueSave(networkKey, values)
  }

  function retry() {
    for (const [key, values] of failedWrites.current) {
      if (key !== networkKey || (state.key === key && state.ready)) queueSave(key, values)
    }
  }

  return {
    values: state.key === networkKey ? state.values : {},
    ready: networkKey !== null && state.key === networkKey && state.ready,
    storageError: [...writeErrors.values(), state.key === networkKey ? state.error : null].filter(Boolean).join(' ') || null,
    canRetry: [...writeErrors.keys()].some((key) => key !== networkKey || (state.key === key && state.ready)),
    retry,
    setDeviceValue,
  }
}

export default useDeviceSettings
