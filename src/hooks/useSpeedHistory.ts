import { useCallback, useEffect, useRef, useState } from 'react'
import { addSpeedSample, emptySpeedHistory, loadSpeedHistory, parseSpeedResult, parseSpeedSchedule, saveSpeedHistory, speedIntervalMs, speedManualCooldownMs } from '../data/speedHistory'
import type { SpeedHistory } from '../data/speedHistory'

function detail(cause: unknown) {
  return cause instanceof Error ? cause.message : 'An unexpected error occurred.'
}

function readHistory(): { saved: SpeedHistory; storageError: string | null; canSave: boolean } {
  try {
    return { saved: loadSpeedHistory(), storageError: null, canSave: true }
  } catch (cause) {
    return {
      saved: emptySpeedHistory(), canSave: false,
      storageError: `Could not load speed history: ${detail(cause)} Existing storage will not be overwritten. New measurements are session-only.`,
    }
  }
}

function useSpeedHistory(enabled: boolean) {
  const [state, setState] = useState(readHistory)
  const current = useRef(state)
  const [testing, setTesting] = useState(false)
  const [now, setNow] = useState(Date.now)
  const manualRequest = useRef<(() => void) | null>(null)
  const runManualTest = useCallback(() => { manualRequest.current?.() }, [])
  const commit = useCallback((saved: SpeedHistory) => {
    let storageError = current.current.storageError
    if (current.current.canSave) {
      try {
        saveSpeedHistory(saved)
        storageError = null
      } catch (cause) {
        storageError = `Could not save speed history: ${detail(cause)} Changes may be lost on reload.`
      }
    }
    current.current = { ...current.current, saved, storageError }
    setState(current.current)
  }, [])
  const dismissError = useCallback(() => {
    commit({ ...current.current.saved, lastError: null })
  }, [commit])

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
  }, [enabled, commit])

  return {
    ...state.saved, storageError: state.storageError, testing, runManualTest, dismissError,
    canRunManual: enabled && !testing && now >= state.saved.nextManualCheckAt,
  }
}

export default useSpeedHistory
