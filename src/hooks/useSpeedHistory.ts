import { useCallback, useEffect, useRef, useState } from 'react'
import { addSpeedSample, assignLegacySpeedHistory, emptySpeedHistory, loadSpeedHistory, loadUnassignedSpeedHistory, parseSpeedResult, parseSpeedSchedule, saveSpeedHistory, speedHistoryLimit, speedIntervalMs, speedManualCooldownMs } from '../data/speedHistory'
import type { SpeedHistory } from '../data/speedHistory'

function detail(cause: unknown) {
  return cause instanceof Error ? cause.message : 'An unexpected error occurred.'
}

function readHistory(key: string | null | undefined): { key: string | null | undefined; saved: SpeedHistory; storageError: string | null; canSave: boolean } {
  if (key === null) return { key, saved: emptySpeedHistory(), storageError: null, canSave: false }
  try {
    return { key, saved: loadSpeedHistory(key), storageError: null, canSave: true }
  } catch (cause) {
    return {
      key, saved: emptySpeedHistory(), canSave: false,
      storageError: `Could not load speed history: ${detail(cause)} Existing storage will not be overwritten. New measurements are session-only.`,
    }
  }
}

function useSpeedHistory(enabled: boolean, networkKey?: string | null, networkIdentity?: string) {
  const [storedState, setState] = useState(() => readHistory(networkKey))
  const current = useRef(storedState)
  const state = storedState.key === networkKey ? storedState : readHistory(networkKey)
  if (state !== storedState) setState(state)
  current.current = state
  const [testing, setTesting] = useState(false)
  const [legacy, setLegacy] = useState<{ key: string | null | undefined; available: boolean; error: string | null }>({
    key: networkKey, available: false, error: null,
  })
  const [now, setNow] = useState(Date.now)
  const manualRequest = useRef<(() => void) | null>(null)
  const runManualTest = useCallback(() => { manualRequest.current?.() }, [])
  const commit = useCallback((saved: SpeedHistory) => {
    if (current.current.key !== networkKey) return
    let storageError = current.current.storageError
    if (current.current.canSave) {
      try {
        if (networkKey !== null) saveSpeedHistory(saved, networkKey)
        storageError = null
      } catch (cause) {
        storageError = `Could not save speed history: ${detail(cause)} Changes may be lost on reload.`
      }
    }
    current.current = { ...current.current, saved, storageError }
    setState(current.current)
  }, [networkKey])
  const dismissError = useCallback(() => {
    commit({ ...current.current.saved, lastError: null })
  }, [commit])

  useEffect(() => {
    if (typeof networkKey !== 'string') {
      setLegacy({ key: networkKey, available: false, error: null })
      return
    }
    try {
      setLegacy({ key: networkKey, available: loadUnassignedSpeedHistory() !== null, error: null })
    } catch (cause) {
      setLegacy({ key: networkKey, available: false, error: `Could not load earlier speed history: ${detail(cause)}` })
    }
  }, [networkKey])

  function importLegacyHistory() {
    if (typeof networkKey !== 'string' || current.current.key !== networkKey || !current.current.canSave ||
      legacy.key !== networkKey || !legacy.available) return
    try {
      const previous = loadUnassignedSpeedHistory()
      if (!previous) throw new Error('Earlier speed history is no longer available for import.')
      const samples = [...new Map([...previous.samples, ...current.current.saved.samples].map((sample) => [sample.id, sample])).values()]
        .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt))
        .slice(-speedHistoryLimit)
      const saved = { ...current.current.saved, samples }
      saveSpeedHistory(saved, networkKey)
      current.current = { ...current.current, saved, storageError: null }
      setState(current.current)
      assignLegacySpeedHistory(networkKey)
      setLegacy({ key: networkKey, available: false, error: null })
    } catch (cause) {
      setLegacy({ key: networkKey, available: true, error: `Could not finish importing earlier speed history: ${detail(cause)} The original history is unchanged.` })
    }
  }

  useEffect(() => {
    setNow(Date.now())
    const remaining = state.saved.nextManualCheckAt - Date.now()
    if (!enabled || remaining <= 0) return
    const timer = setTimeout(() => setNow(Date.now()), remaining)
    return () => clearTimeout(timer)
  }, [enabled, state.saved.nextManualCheckAt])

  useEffect(() => {
    if (!enabled) {
      setTesting(false)
      return
    }
    let active = true
    let controller: AbortController | null = null
    let timeout: ReturnType<typeof setTimeout> | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    let running = false

    function schedule() {
      if (timer !== null) clearTimeout(timer)
      timer = setTimeout(() => { void check() }, Math.max(0, current.current.saved.nextCheckAt - Date.now()))
    }

    async function check(manual = false) {
      if (!active || running) return
      const startedAt = Date.now()
      if (manual && startedAt < current.current.saved.nextManualCheckAt) return
      if (!manual && !current.current.saved.pending && current.current.saved.nextCheckAt > startedAt) {
        schedule()
        return
      }
      if (timer !== null) clearTimeout(timer)
      running = true
      commit({
        ...current.current.saved, pending: true, nextCheckAt: startedAt + speedIntervalMs,
        nextManualCheckAt: startedAt + speedManualCooldownMs, lastError: null,
      })
      setTesting(true)
      controller = new AbortController()
      let timedOut = false
      timeout = setTimeout(() => {
        timedOut = true
        controller?.abort()
      }, 75000)
      try {
        const headers: Record<string, string> = { 'X-Homefield-Speed': '1' }
        if (manual) headers['X-Homefield-Speed-Mode'] = 'manual'
        if (networkIdentity !== undefined) headers['X-Homefield-Network'] = encodeURIComponent(networkIdentity)
        const response = await fetch('/api/speed', {
          method: 'POST', headers, signal: controller.signal,
        })
        if (!response.ok) {
          if (response.status === 404) throw new Error('Restart the local service with pnpm run server to enable speed tests.')
          const body: unknown = await response.json()
          if (active && typeof body === 'object' && body !== null && 'nextManualCheckAt' in body) {
            commit({ ...current.current.saved, ...parseSpeedSchedule(body) })
          }
          throw new Error(typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
            ? body.error : `Local service returned HTTP ${response.status}.`)
        }
        const result = parseSpeedResult(await response.json())
        if (active) commit({
          samples: addSpeedSample(current.current.saved.samples, result.sample),
          nextCheckAt: result.nextCheckAt, nextManualCheckAt: result.nextManualCheckAt, pending: false, lastError: null,
        })
      } catch (cause) {
        if (active) commit({
          ...current.current.saved, pending: false,
          lastError: timedOut ? 'The speed test timed out.'
            : cause instanceof TypeError ? 'Could not reach the local service. Start it with pnpm run server.' : detail(cause),
        })
      } finally {
        running = false
        if (timeout !== null) clearTimeout(timeout)
        if (active) {
          setTesting(false)
          schedule()
        }
      }
    }

    manualRequest.current = () => { void check(true) }
    void check()
    return () => {
      active = false
      manualRequest.current = null
      if (timer !== null) clearTimeout(timer)
      if (timeout !== null) clearTimeout(timeout)
      controller?.abort()
    }
  }, [enabled, commit, networkIdentity])

  return {
    ...state.saved, storageError: state.storageError, testing, runManualTest, dismissError,
    canRunManual: enabled && !testing && now >= state.saved.nextManualCheckAt,
    canImportLegacy: legacy.key === networkKey && legacy.available && state.canSave,
    legacyImportError: legacy.key === networkKey ? legacy.error : null,
    importLegacyHistory,
  }
}

export default useSpeedHistory
