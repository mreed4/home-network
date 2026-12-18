import { useEffect, useRef, useState } from 'react'
import { loadDiscoveryNetworks } from '../data/discoveredDevices'
import { loadKnownNetworks, networkId, parseNetworkIdentity, rememberNetwork, saveKnownNetworks } from '../data/networks'
import type { SavedNetwork } from '../data/networks'

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}

function useKnownNetworks(onNetworkChange: () => void) {
  const [networks, setNetworks] = useState<SavedNetwork[]>([])
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const onChange = useRef(onNetworkChange)
  onChange.current = onNetworkChange

  useEffect(() => {
    let active = true
    let pending = false
    let lastId: string | null = null
    let snapshotsLoaded = false
    let controller: AbortController | null = null

    async function check() {
      if (pending) return
      pending = true
      controller = new AbortController()
      const requestController = controller
      const timeout = setTimeout(() => requestController.abort(), 20000)
      try {
        const snapshots = snapshotsLoaded ? [] : await loadDiscoveryNetworks()
        const saved = loadKnownNetworks(snapshots)
        if (!snapshotsLoaded) {
          saveKnownNetworks(saved)
          snapshotsLoaded = true
        }
        if (active) setNetworks(saved)
        const response = await fetch('/api/current-network', {
          method: 'POST',
          headers: { 'X-Homefield-Current-Network': '1' },
          signal: requestController.signal,
        })
        if (!response.ok) {
          if (response.status === 404) throw new Error('Restart the local service with pnpm run server to detect networks.')
          const body: unknown = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
          const detail = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
            ? body.error : `HTTP ${response.status}`
          throw new Error(detail)
        }
        const identity = parseNetworkIdentity(await response.json())
        const latest = loadKnownNetworks([])
        if (identity.networkName === null && latest.some((entry) => entry.routeKey === identity.networkKey && entry.name !== null)) {
          throw new Error(`${identity.networkNameWarning ?? 'The network name is unavailable.'} Cannot distinguish this connection from saved networks.`)
        }
        const updated = rememberNetwork(latest, identity)
        if (updated !== latest) saveKnownNetworks(updated)
        if (!active) return
        const id = networkId(identity.networkKey, identity.networkName)
        setNetworks(updated)
        setCurrentId(id)
        setError(identity.networkNameWarning)
        if (lastId !== null && lastId !== id) {
          setSelectedId(null)
          onChange.current()
        }
        lastId = id
      } catch (cause) {
        if (active) {
          setCurrentId(null)
          setError(`Could not detect the current network: ${message(cause)}`)
        }
      } finally {
        clearTimeout(timeout)
        if (controller === requestController) controller = null
        pending = false
      }
    }

    void check()
    const interval = setInterval(() => { void check() }, 60000)
    window.addEventListener('online', check)
    return () => {
      active = false
      clearInterval(interval)
      controller?.abort()
      window.removeEventListener('online', check)
    }
  }, [])

  return {
    networks,
    current: networks.find((network) => network.id === currentId) ?? null,
    selected: networks.find((network) => network.id === (selectedId ?? currentId)) ?? null,
    selectNetwork: (id: string) => setSelectedId(id === currentId ? null : id),
    error,
  }
}

export default useKnownNetworks
