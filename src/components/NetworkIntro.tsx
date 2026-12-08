import { CircleHelp, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function NetworkIntro() {
  const { discovery } = useNetworkContext()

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
          <div><span>NETWORK</span><strong>Your network</strong></div>
        </div>
      </section>

      <div className="scan-notice">
        <CircleHelp size={17} />
        <p><strong>{discovery.snapshot ? 'Showing the last scan.' : 'No scan yet.'}</strong> Results may be incomplete, out of date, or from a different network; scan to check the current network.</p>
      </div>
      <div className="discovery-controls">
          <button type="button" className="discovery-button" disabled={discovery.loading || discovery.scanning || !discovery.canScan} onClick={discovery.scan}>
            {discovery.loading ? 'Loading saved devices...' : discovery.scanning ? 'Detecting devices...' : 'Detect devices'}
          </button>
          <span role="status">{discovery.scanning ? 'Scanning the current network...' : discovery.snapshot ? `Last scanned ${new Date(discovery.snapshot.scannedAt).toLocaleString()}` : 'Scans only run when requested.'}</span>
      </div>
      {discovery.error && <p className="storage-notice discovery-error" role="alert">{discovery.error}</p>}
      {discovery.snapshot?.nameLookupWarning && (
        <p className="storage-notice discovery-error" role="status">{discovery.snapshot.nameLookupWarning}</p>
      )}
    </>
  )
}

export default NetworkIntro
