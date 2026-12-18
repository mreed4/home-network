import type { ReactNode } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import FloatingNotice from './FloatingNotice'
import ScanProgress from './ScanProgress'
import SpeedTestAction from './SpeedTestAction'
import type useSpeedHistory from '../hooks/useSpeedHistory'
import type useInternetStatus from '../hooks/useInternetStatus'

type Props = {
  internetStatus: ReturnType<typeof useInternetStatus>
  demoInternetConnected?: boolean
  showScanControls?: boolean
  internetError?: string | null
  peopleAction?: ReactNode
  testNotices?: number[]
  dismissTestNotice?: (id: number) => void
  showSpeedAction?: boolean
  speedTest?: Pick<ReturnType<typeof useSpeedHistory>, 'testing' | 'canRunManual' | 'nextManualCheckAt' | 'runManualTest' | 'lastError' | 'dismissError'>
}

function NetworkIntro({ internetStatus, demoInternetConnected = true, showScanControls = true, showSpeedAction = true, speedTest, internetError = null, peopleAction, testNotices, dismissTestNotice }: Props) {
  const { discovery, selectedNetwork, selectionError, routerVisibilityError, viewedNetwork, isViewingCurrent, networkDetectionError } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const isHistorical = !isDummy && !!viewedNetwork && !isViewingCurrent
  const internetState = isDummy ? demoInternetConnected ? 'sample' : 'unreachable' : !internetStatus.networkConnected ? 'unreachable' : internetStatus.state
  const internetLabel = isDummy && !demoInternetConnected ? 'Simulated internet outage' : !isDummy && !internetStatus.networkConnected ? 'Browser reports no network connection' : {
    sample: 'Internet status unavailable in demo mode',
    checking: 'Checking internet connectivity',
    reachable: 'Internet connectivity endpoint reachable',
    unreachable: 'Internet connectivity endpoint unreachable',
    unknown: 'Internet connectivity check unavailable',
  }[internetState]
  const internetMessage = internetError ?? (!isDummy && internetStatus.networkConnected && internetStatus.state === 'unreachable'
    ? 'Internet access or the connectivity endpoint may be blocked.'
    : null)
  return (
    <>
      <section className="intro">
        <div>
          <div className="network-title">
            <span className="internet-status-dot" data-state={internetState} role="status" title={internetLabel}>
              <span className="sr-only">{internetLabel}</span>
            </span>
            <h1>{isDummy ? 'Dummy network' : viewedNetwork?.name ?? discovery.snapshot?.networkName ?? 'Actual network'}</h1>
          </div>
          <p>{isHistorical ? 'Viewing saved devices. Connect to this network for live checks.' : 'A clearer picture of everything on your home network.'}</p>
        </div>
        {!isDummy && showScanControls && (
          <div className="scan-action">
            <div className="discovery-status">
              {isHistorical ? <span>Connect to this network to detect devices.</span> : discovery.scanning
                ? <ScanProgress />
                : <span role="status">{discovery.snapshot ? `Last scanned ${new Date(discovery.snapshot.scannedAt).toLocaleString()}` : 'Scans only run when requested.'}</span>}
            </div>
            <button type="button" className="discovery-button" disabled={discovery.loading || discovery.scanning || !discovery.canScan} onClick={discovery.scan}>
              {discovery.loading ? 'Loading saved devices...' : discovery.scanning ? 'Detecting devices...' : 'Detect devices'}
            </button>
          </div>
        )}
        {!isDummy && !showScanControls && showSpeedAction && speedTest && <SpeedTestAction speedTest={speedTest} />}
        {peopleAction}
      </section>

      <FloatingNotice internetMessage={internetMessage} speedError={speedTest?.lastError ?? null} dismissSpeedError={() => speedTest?.dismissError()} testNotices={testNotices} dismissTestNotice={dismissTestNotice} />
      {selectionError && <p className="storage-notice" role="alert">{selectionError}</p>}
      {networkDetectionError && <p className="storage-notice" role="alert">{networkDetectionError}</p>}
      {!isDummy && routerVisibilityError && <p className="storage-notice discovery-error" role="alert">{routerVisibilityError}</p>}
      {!isDummy && discovery.error && <p className="storage-notice discovery-error" role="alert">{discovery.error}</p>}
    </>
  )
}

export default NetworkIntro
