import { CircleHelp, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import ScanProgress from './ScanProgress'

function NetworkIntro() {
  const { discovery, selectedNetwork, selectionError, showRouter, toggleRouter, routerVisibilityError } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'

  return (
    <>
      <section className="intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> NETWORK OVERVIEW</div>
          <h1>A little more connected<span className="heading-period">.</span></h1>
          <p>A clearer picture of everything on your home network.</p>
        </div>
        <div className="intro-badge">
          <span className="intro-badge-icon"><Wifi size={20} /></span>
          <div><span>NETWORK</span><strong>{isDummy ? 'Dummy network' : discovery.snapshot?.networkName ?? 'Actual network'}</strong></div>
        </div>
      </section>

      <div className="scan-notice">
        <CircleHelp size={17} />
        {isDummy
          ? <p><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</p>
          : <p><strong>{discovery.snapshot ? 'Showing the last scan.' : 'No scan yet.'}</strong> Results may be incomplete, out of date, or from a different network; scan to check the current network.</p>}
      </div>
      {selectionError && <p className="storage-notice" role="alert">{selectionError}</p>}
      {!isDummy && <div className="discovery-controls">
          <button type="button" className="discovery-button" disabled={discovery.loading || discovery.scanning || !discovery.canScan} onClick={discovery.scan}>
            {discovery.loading ? 'Loading saved devices...' : discovery.scanning ? 'Detecting devices...' : 'Detect devices'}
          </button>
          {discovery.scanning
            ? <ScanProgress />
            : <span role="status">{discovery.snapshot ? `Last scanned ${new Date(discovery.snapshot.scannedAt).toLocaleString()}` : 'Scans only run when requested.'}</span>}
          <button type="button" className="router-toggle" role="switch" aria-checked={showRouter} onClick={toggleRouter}>
            <span className="router-toggle-track" aria-hidden="true"><span /></span>
            Show router
          </button>
      </div>}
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
