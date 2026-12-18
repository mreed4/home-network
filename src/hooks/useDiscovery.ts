import { useEffect, useRef, useState } from 'react'
import { loadDiscovery, loadDiscoveryForNetwork, mergeDeviceStatus, mergeScan, parseScanResult, saveDiscovery } from '../data/discoveredDevices'
import type { DiscoverySnapshot } from '../data/discoveredDevices'
import { deviceStatusEvents, scanEvents } from '../data/networkEvents'
import type { EventDraft } from '../data/networkEvents'
import type { SavedNetwork } from '../data/networks'

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}

type NetworkView = { network: SavedNetwork | null; isCurrent: boolean }

function useDiscovery(addEvents?: (events: readonly EventDraft[]) => void, monitoringEnabled = false, view?: NetworkView) {
  const [snapshot, setSnapshot] = useState<DiscoverySnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [canScan, setCanScan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [monitorError, setMonitorError] = useState<string | null>(null)
  const [scanTiming, setScanTiming] = useState<{ startedAt: number; estimatedSeconds: number } | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null | undefined>(undefined)
  const scanInProgress = useRef(false)
  const snapshotRef = useRef<DiscoverySnapshot | null>(null)
  const monitorInProgress = useRef<Promise<void> | null>(null)
  const lastScanSeconds = useRef<number | null>(null)
  const viewRef = useRef(view)
  viewRef.current = view
  const viewKey = view?.network?.storageKey ?? null

  useEffect(() => {
    let active = true
    setLoading(true)
    setCanScan(false)
    setError(null)
    setMonitorError(null)
    snapshotRef.current = null
    const request = view === undefined ? loadDiscovery() : viewKey ? loadDiscoveryForNetwork(viewKey) : Promise.resolve(null)
    request
      .then((saved) => {
        if (!active) return
        snapshotRef.current = saved
        setSnapshot(saved)
        setLoadedKey(viewKey)
        setCanScan(true)
      })
      .catch((cause: unknown) => {
        if (active) {
          setSnapshot(null)
          setLoadedKey(viewKey)
          setError(`Could not load saved devices. Refresh to retry: ${message(cause)}`)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [view === undefined, viewKey])

  useEffect(() => {
    if (!monitoringEnabled || !canScan) return
    let active = true
    let controller: AbortController | null = null
    async function check() {
      const previous = snapshotRef.current
      if (!previous || previous.devices.length === 0 || scanInProgress.current || monitorInProgress.current) return
      const run = async () => {
        const requestController = new AbortController()
        controller = requestController
        let timedOut = false
        const timeout = setTimeout(() => {
          timedOut = true
          requestController.abort()
        }, 90000)
        try {
          const response = await fetch('/api/device-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Homefield-Device-Status': '1' },
            signal: requestController.signal,
            body: JSON.stringify({
              networkKey: view?.network?.routeKey ?? previous.networkKey,
              ...(view?.network ? { networkName: view.network.name } : {}),
              devices: previous.devices.map(({ ip, mac }) => ({ ip, mac })),
            }),
          })
          if (!response.ok) {
            const body: unknown = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
            const detail = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
              ? body.error : `HTTP ${response.status}`
            throw new Error(detail)
          }
          const result: unknown = await response.json()
          if (view?.network && typeof result === 'object' && result !== null && 'networkKey' in result &&
            result.networkKey === view.network.routeKey) {
            Object.assign(result, { networkKey: previous.networkKey })
          }
          const updated = mergeDeviceStatus(previous, result)
          if (!active) return
          await saveDiscovery(updated, previous)
          if (!active) return
          snapshotRef.current = updated
          setSnapshot(updated)
          setMonitorError(null)
          addEvents?.(deviceStatusEvents(previous, updated))
        } catch (cause) {
          if (active) {
            const detail = timedOut ? 'The local service timed out.'
              : cause instanceof TypeError ? 'Could not reach the discovery service. Start it with pnpm run server.' : message(cause)
            setMonitorError(`Device status check failed: ${detail}`)
          }
        } finally {
          clearTimeout(timeout)
          if (controller === requestController) controller = null
        }
      }
      const pending = run()
      monitorInProgress.current = pending
      try {
        await pending
      } finally {
        monitorInProgress.current = null
      }
    }
    void check()
    const interval = setInterval(() => { void check() }, 60000)
    return () => { active = false; clearInterval(interval); controller?.abort() }
  }, [monitoringEnabled, canScan, addEvents, view?.network?.id])

  async function scan() {
    if (!canScan || scanInProgress.current || view !== undefined && (!view.network || !view.isCurrent || loadedKey !== viewKey)) return
    const requestedView = view
    scanInProgress.current = true
    const startedAt = performance.now()
    setScanTiming({ startedAt, estimatedSeconds: lastScanSeconds.current ?? 30 })
    setScanning(true)
    setError(null)
    const activity = { source: 'activity', networkKey: null, networkName: null } as const
    addEvents?.([{ ...activity, level: 'info', message: 'Device scan started on the current network.' }])
    try {
      if (monitorInProgress.current) await monitorInProgress.current
      const response = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'X-Homefield-Scan': '1' },
      })
      if (!response.ok) {
        const body: unknown = response.headers.get('content-type')?.includes('application/json')
          ? await response.json() : null
        const detail = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
          ? body.error : `HTTP ${response.status}`
        throw new Error(detail)
      }
      const result = parseScanResult(await response.json())
      if (requestedView?.network) {
        if (result.networkKey !== requestedView.network.routeKey || (result.networkName ?? null) !== requestedView.network.name ||
          viewRef.current?.network?.id !== requestedView.network.id || !viewRef.current?.isCurrent) {
          throw new Error('The current network changed during the scan. Detect devices again.')
        }
        result.networkKey = requestedView.network.storageKey
      }
      const current = snapshotRef.current
      let previous = current
      if (current?.networkKey !== result.networkKey) {
        try {
          previous = await loadDiscoveryForNetwork(result.networkKey)
        } catch (cause) {
          throw new Error(`Could not load saved devices for this network: ${message(cause)}`)
        }
      }
      const updated = mergeScan(previous, result)
      if (requestedView && (viewRef.current?.network?.id !== requestedView.network?.id || !viewRef.current?.isCurrent)) {
        throw new Error('The current network changed during the scan. Detect devices again.')
      }
      try {
        await saveDiscovery(updated, current)
      } catch (cause) {
        const detail = `Scan completed, but results could not be saved. Previous results are still shown: ${message(cause)}`
        setError(detail)
        addEvents?.([{ ...activity, level: 'error', message: detail }])
        return
      }
      if (requestedView && (viewRef.current?.network?.id !== requestedView.network?.id || !viewRef.current?.isCurrent)) return
      snapshotRef.current = updated
      setSnapshot(updated)
      setMonitorError(null)
      addEvents?.(scanEvents(previous, updated))
      lastScanSeconds.current = Math.max(1, Math.ceil((performance.now() - startedAt) / 1000))
    } catch (cause) {
      const detail = cause instanceof TypeError
        ? 'Could not reach the discovery service. Start it with pnpm run server.'
        : message(cause)
      setError(`Could not detect devices: ${detail}`)
      addEvents?.([{ ...activity, level: 'error', message: `Device scan failed: ${detail}` }])
    } finally {
      scanInProgress.current = false
      setScanning(false)
      setScanTiming(null)
    }
  }

  const matchesView = view === undefined || loadedKey === viewKey
  return {
    snapshot: matchesView ? snapshot : null,
    loading: loading || !matchesView,
    scanning,
    canScan: canScan && matchesView && (view === undefined || !!view.network && view.isCurrent),
    error, monitorError, scanTiming, scan,
  }
}

export default useDiscovery
