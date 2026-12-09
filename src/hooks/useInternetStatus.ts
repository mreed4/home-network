import { useEffect, useState } from 'react'

type InternetStatus = {
  state: 'checking' | 'reachable' | 'unreachable' | 'unknown'
  error: string | null
}

function useInternetStatus(enabled: boolean): InternetStatus {
  const [status, setStatus] = useState<InternetStatus>({ state: 'checking', error: null })

  useEffect(() => {
    if (!enabled) return
    let active = true
    let pending = false
    let controller: AbortController | null = null
    let timeout: ReturnType<typeof setTimeout> | null = null

    async function check() {
      if (pending) return
      pending = true
      controller = new AbortController()
      let timedOut = false
      timeout = setTimeout(() => {
        timedOut = true
        controller?.abort()
      }, 7000)
      setStatus({ state: 'checking', error: null })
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
        if (active) setStatus({ state: result.reachable ? 'reachable' : 'unreachable', error: null })
      } catch (error) {
        if (active) {
          const detail = timedOut ? 'The local service timed out.'
            : error instanceof TypeError ? 'Could not reach the local service.'
              : error instanceof Error ? error.message : 'An unexpected error occurred.'
          setStatus({ state: 'unknown', error: `${detail} Start or restart it with pnpm run server.` })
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
  }, [enabled])

  return status
}

export default useInternetStatus
