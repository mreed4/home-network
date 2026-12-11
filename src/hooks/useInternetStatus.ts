import { useEffect, useRef, useState } from 'react'
import type { EventDraft } from '../data/networkEvents'

type InternetStatus = {
  state: 'checking' | 'reachable' | 'unreachable' | 'unknown'
  error: string | null
}

function useInternetStatus(enabled: boolean, addEvents?: (events: readonly EventDraft[]) => void) {
  const [status, setStatus] = useState<InternetStatus>({ state: 'checking', error: null })
  const lastResult = useRef<InternetStatus['state'] | null>(null)
  const [networkConnected, setNetworkConnected] = useState(() => navigator.onLine !== false)

  useEffect(() => {
    let lastConnected = navigator.onLine !== false
    const updateConnection = () => {
      const connected = navigator.onLine !== false
      if (connected === lastConnected) return
      lastConnected = connected
      setNetworkConnected(connected)
      if (enabled) addEvents?.([{
        source: 'live', level: connected ? 'info' : 'warning', networkKey: null, networkName: null,
        message: connected ? 'Browser reports a network connection is available.' : 'Browser reports no network connection.',
      }])
    }
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    setNetworkConnected(navigator.onLine !== false)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [enabled, addEvents])

  useEffect(() => {
    if (!enabled || !networkConnected) return
    let active = true
    let pending = false
    let controller: AbortController | null = null
    let timeout: ReturnType<typeof setTimeout> | null = null
    function report(next: InternetStatus) {
      if (!active) return
      setStatus(next)
      if (next.state !== lastResult.current) {
        lastResult.current = next.state
        addEvents?.([{
          source: 'live', level: next.state === 'reachable' ? 'info' : 'warning',
          networkKey: null, networkName: null,
          message: next.state === 'reachable' ? 'Internet connectivity endpoint is reachable.'
            : next.state === 'unreachable' ? 'Internet connectivity endpoint is unreachable; internet access or the endpoint may be blocked.'
              : `Internet check unavailable: ${next.error}`,
        }])
      }
    }

    async function check() {
      if (pending) return
      pending = true
      controller = new AbortController()
      let timedOut = false
      timeout = setTimeout(() => {
        timedOut = true
        controller?.abort()
      }, 7000)
      setStatus((current) => current.state === 'unreachable' ? current : { state: 'checking', error: null })
      try {
        const response = await fetch('/api/internet', {
          method: 'POST',
          headers: { 'X-Homefield-Internet': '1' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Local service returned HTTP ${response.status}.`)
        const result: unknown = await response.json()
        if (typeof result !== 'object' || result === null || !('reachable' in result) || typeof result.reachable !== 'boolean') {
          throw new Error('Local service returned an invalid response.')
        }
        report({ state: result.reachable ? 'reachable' : 'unreachable', error: null })
      } catch (error) {
        if (active) {
          const detail = timedOut ? 'The local service timed out.'
            : error instanceof TypeError ? 'Could not reach the local service.'
              : error instanceof Error ? error.message : 'An unexpected error occurred.'
          report({ state: 'unknown', error: `${detail} Start or restart it with pnpm run server.` })
        }
      } finally {
        if (timeout !== null) clearTimeout(timeout)
        timeout = null
        controller = null
        pending = false
      }
    }

    void check()
    const interval = setInterval(() => { void check() }, 60000)
    return () => {
      active = false
      clearInterval(interval)
      if (timeout !== null) clearTimeout(timeout)
      controller?.abort()
    }
  }, [enabled, networkConnected, addEvents])

  return { ...status, networkConnected }
}

export default useInternetStatus
