import { CircleHelp, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import useNoticeDismissal from '../hooks/useNoticeDismissal'

type Notice = {
  id: string
  visible: boolean
  role?: 'alert' | 'status'
  content: ReactNode
  dismissLabel: string
  dismiss: () => void
}

function FloatingNotice({ internetMessage, speedError, dismissSpeedError, testNotices = [], dismissTestNotice }: {
  internetMessage: string | null
  speedError: string | null
  dismissSpeedError: () => void
  testNotices?: number[]
  dismissTestNotice?: (id: number) => void
}) {
  const { discovery, selectedNetwork, viewedNetwork, isViewingCurrent } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const isHistorical = !isDummy && !!viewedNetwork && !isViewingCurrent
  const snapshot = discovery.snapshot
  const scanKey = JSON.stringify(isDummy ? ['dummy', null, null] : ['actual', snapshot?.networkKey ?? null, snapshot?.scannedAt ?? null])
  const scanNotice = useNoticeDismissal(scanKey)
  const internetNotice = useNoticeDismissal(JSON.stringify(internetMessage), 'internet')
  const deviceStatusNotice = useNoticeDismissal(JSON.stringify(discovery.monitorError ?? null), 'device-status')
  const nameLookupNotice = useNoticeDismissal(JSON.stringify(JSON.stringify([
    snapshot?.networkKey ?? null, snapshot?.scannedAt ?? null, snapshot?.nameLookupWarning ?? null,
  ])), 'name-lookup')
  const networkNameNotice = useNoticeDismissal(JSON.stringify(JSON.stringify([
    snapshot?.networkKey ?? null, snapshot?.scannedAt ?? null, snapshot?.networkNameWarning ?? null,
  ])), 'network-name')

  const notices: Notice[] = [
    {
      id: JSON.stringify(['scan', scanKey]),
      visible: !scanNotice.dismissed && (isDummy || !discovery.loading),
      content: isDummy
        ? <><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</>
        : isHistorical
          ? <><strong>{snapshot ? 'Showing saved devices.' : 'No scan yet.'}</strong> Connect to this network to scan for devices.</>
          : <><strong>{snapshot ? 'Showing saved devices.' : 'No scan yet.'}</strong> Results may be incomplete, out of date, or from a different network; scan to check the current network.</>,
      dismissLabel: 'Dismiss scan notice', dismiss: scanNotice.dismiss,
    },
    {
      id: JSON.stringify(['network-name', snapshot?.networkKey, snapshot?.scannedAt, snapshot?.networkNameWarning]),
      visible: !isDummy && !!snapshot?.networkNameWarning && !networkNameNotice.dismissed, role: 'status',
      content: snapshot?.networkNameWarning, dismissLabel: 'Dismiss network name warning', dismiss: networkNameNotice.dismiss,
    },
    {
      id: JSON.stringify(['name-lookup', snapshot?.networkKey, snapshot?.scannedAt, snapshot?.nameLookupWarning]),
      visible: !isDummy && !!snapshot?.nameLookupWarning && !nameLookupNotice.dismissed, role: 'status',
      content: snapshot?.nameLookupWarning, dismissLabel: 'Dismiss device name lookup warning', dismiss: nameLookupNotice.dismiss,
    },
    {
      id: JSON.stringify(['device-status', discovery.monitorError]),
      visible: !isDummy && !isHistorical && !!discovery.monitorError && !deviceStatusNotice.dismissed, role: 'alert',
      content: discovery.monitorError, dismissLabel: 'Dismiss device status check error', dismiss: deviceStatusNotice.dismiss,
    },
    {
      id: JSON.stringify(['internet', internetMessage]),
      visible: !isDummy && !isHistorical && !!internetMessage && !internetNotice.dismissed, role: 'alert',
      content: <><strong>Internet check:</strong> {internetMessage}</>,
      dismissLabel: 'Dismiss internet check error', dismiss: internetNotice.dismiss,
    },
    {
      id: JSON.stringify(['speed', speedError]),
      visible: !isDummy && !isHistorical && !!speedError, role: 'alert',
      content: <><strong>Speed test failed:</strong> {speedError} Previous measurements are unchanged. Automatic retry is scheduled.</>,
      dismissLabel: 'Dismiss speed test error', dismiss: dismissSpeedError,
    },
    ...testNotices.map((id): Notice => ({
      id: JSON.stringify(['test', id]), visible: true, role: 'status',
      content: <>Test notice {id}</>, dismissLabel: `Dismiss test notice ${id}`,
      dismiss: () => dismissTestNotice?.(id),
    })),
  ]
  const visibleNotices = notices.filter((notice) => notice.visible)
  const [order, setOrder] = useState<string[]>([])
  const visibleIds = new Set(visibleNotices.map((notice) => notice.id))
  const nextOrder = [
    ...order.filter((id) => visibleIds.has(id)),
    ...visibleNotices.map((notice) => notice.id).filter((id) => !order.includes(id)),
  ]
  if (order.length !== nextOrder.length || order.some((id, index) => id !== nextOrder[index])) {
    setOrder(nextOrder)
  }
  const noticesById = new Map(visibleNotices.map((notice) => [notice.id, notice]))
  const topNotice = noticesById.get(nextOrder[nextOrder.length - 1])
  const lastEscapeDismissal = useRef(-Infinity)
  useEffect(() => {
    if (!topNotice) return
    const dismiss = topNotice.dismiss
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || event.isComposing) return
      const now = Date.now()
      if (now - lastEscapeDismissal.current < 250) return
      lastEscapeDismissal.current = now
      event.preventDefault()
      dismiss()
    }
    document.addEventListener('keydown', dismissOnEscape)
    return () => document.removeEventListener('keydown', dismissOnEscape)
  }, [topNotice])
  const stackOffset = `min(${Math.max(0, nextOrder.length - 1) * 3}px, max(0px, calc(100dvh - 120px)))`
  const dismissalErrors = [
    scanNotice.error,
    ...(!isDummy ? [internetNotice.error, deviceStatusNotice.error, nameLookupNotice.error, networkNameNotice.error] : []),
  ]

  return (
    <>
      {topNotice && <div className="floating-notices" aria-label="Notifications" style={{ paddingTop: stackOffset }}>
        <div className="floating-notice-deck">
          {nextOrder.slice(0, -1).reverse().map((id, index) => (
            <div className="scan-notice-card" aria-hidden="true" key={id} style={{ transform: `translateY(calc(-1 * min(${(index + 1) * 3}px, ${stackOffset})))`, zIndex: -index - 1 }} />
          ))}
          <div className="scan-notice" role={topNotice.role} style={{ maxHeight: `calc(100dvh - 24px - ${stackOffset})` }}>
            <CircleHelp size={17} />
            <p>{topNotice.content}</p>
            <button type="button" className="dismiss-scan-notice" aria-label={topNotice.dismissLabel} onClick={topNotice.dismiss}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>}
      {dismissalErrors.map((error, index) => error && <p className="storage-notice" role="alert" key={index}>{error}</p>)}
    </>
  )
}

export default FloatingNotice
