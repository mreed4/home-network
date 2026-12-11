import { useState } from 'react'
import { CircleHelp, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import ScanProgress from './ScanProgress'

function NetworkIntro() {
  const { discovery, selectedNetwork, selectionError, routerVisibilityError } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const noticeKey = JSON.stringify([selectedNetwork, discovery.snapshot?.networkKey, discovery.snapshot?.scannedAt])
  const [dismissedNotice, setDismissedNotice] = useState<string | null>(null)

  return (
    <>
      <section className="intro">
        <div>
          <h1>{isDummy ? 'Dummy network' : discovery.snapshot?.networkName ?? 'Actual network'}</h1>
          <p>A clearer picture of everything on your home network.</p>
        </div>
        {!isDummy && (
          <div className="scan-action">
            <button type="button" className="discovery-button" disabled={discovery.loading || discovery.scanning || !discovery.canScan} onClick={discovery.scan}>
              {discovery.loading ? 'Loading saved devices...' : discovery.scanning ? 'Detecting devices...' : 'Detect devices'}
            </button>
            <div className="discovery-status">
              {discovery.scanning
                ? <ScanProgress />
                : <span role="status">{discovery.snapshot ? `Last scanned ${new Date(discovery.snapshot.scannedAt).toLocaleString()}` : 'Scans only run when requested.'}</span>}
            </div>
          </div>
        )}
      </section>

      {dismissedNotice !== noticeKey && <div className="scan-notice">
        <CircleHelp size={17} />
        {isDummy
          ? <p><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</p>
          : <p><strong>{discovery.snapshot ? 'Showing the last scan.' : 'No scan yet.'}</strong> Results may be incomplete, out of date, or from a different network; scan to check the current network.</p>}
        <button type="button" className="dismiss-scan-notice" aria-label="Dismiss scan notice" onClick={() => setDismissedNotice(noticeKey)}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>}
      {selectionError && <p className="storage-notice" role="alert">{selectionError}</p>}
      {!isDummy && routerVisibilityError && <p className="storage-notice discovery-error" role="alert">{routerVisibilityError}</p>}
      {!isDummy && discovery.error && <p className="storage-notice discovery-error" role="alert">{discovery.error}</p>}
      {!isDummy && discovery.snapshot?.nameLookupWarning && (
        <p className="storage-notice discovery-error" role="status">{discovery.snapshot.nameLookupWarning}</p>
      )}
      {!isDummy && discovery.snapshot?.networkNameWarning && (
        <p className="storage-notice discovery-error" role="status">{discovery.snapshot.networkNameWarning}</p>
      )}
    </>
  )
}

export default NetworkIntro
