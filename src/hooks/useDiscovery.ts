import { useEffect, useRef, useState } from 'react'
import { loadDiscovery, loadDiscoveryForNetwork, mergeScan, parseScanResult, saveDiscovery } from '../data/discoveredDevices'
import type { DiscoverySnapshot } from '../data/discoveredDevices'

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}

function useDiscovery() {
  const [snapshot, setSnapshot] = useState<DiscoverySnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [canScan, setCanScan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scanTiming, setScanTiming] = useState<{ startedAt: number; estimatedSeconds: number } | null>(null)
  const scanInProgress = useRef(false)
  const lastScanSeconds = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    loadDiscovery()
      .then((saved) => {
        if (!active) return
        setSnapshot(saved)
        setCanScan(true)
      })
      .catch((cause: unknown) => {
        if (active) setError(`Could not load saved devices. Refresh to retry: ${message(cause)}`)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function scan() {
    if (!canScan || scanInProgress.current) return
    scanInProgress.current = true
    const startedAt = performance.now()
    setScanTiming({ startedAt, estimatedSeconds: lastScanSeconds.current ?? 30 })
    setScanning(true)
    setError(null)
    try {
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
      let previous = snapshot
      if (snapshot?.networkKey !== result.networkKey) {
        try {
          previous = await loadDiscoveryForNetwork(result.networkKey)
        } catch (cause) {
          throw new Error(`Could not load saved devices for this network: ${message(cause)}`)
        }
      }
      const updated = mergeScan(previous, result)
      try {
        await saveDiscovery(updated, snapshot)
      } catch (cause) {
        setError(`Scan completed, but results could not be saved. Previous results are still shown: ${message(cause)}`)
        return
      }
      setSnapshot(updated)
      lastScanSeconds.current = Math.max(1, Math.ceil((performance.now() - startedAt) / 1000))
    } catch (cause) {
      const detail = cause instanceof TypeError
        ? 'Could not reach the discovery service. Start it with pnpm run server.'
        : message(cause)
      setError(`Could not detect devices: ${detail}`)
    } finally {
      scanInProgress.current = false
      setScanning(false)
      setScanTiming(null)
    }
  }

  return { snapshot, loading, scanning, canScan, error, scanTiming, scan }
}

export default useDiscovery
