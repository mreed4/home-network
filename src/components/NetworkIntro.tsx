import { CircleHelp, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import useNoticeDismissal from '../hooks/useNoticeDismissal'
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
  speedTest?: Pick<ReturnType<typeof useSpeedHistory>, 'testing' | 'canRunManual' | 'nextManualCheckAt' | 'runManualTest' | 'lastError' | 'dismissError'>
}

function NetworkIntro({ internetStatus, demoInternetConnected = true, showScanControls = true, speedTest, internetError = null, peopleAction }: Props) {
  const { discovery, selectedNetwork, selectionError, routerVisibilityError } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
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
  const noticeKey = JSON.stringify(isDummy ? ['dummy', null, null] : ['actual', discovery.snapshot?.networkKey ?? null, discovery.snapshot?.scannedAt ?? null])
  const notice = useNoticeDismissal(noticeKey)
  const internetNotice = useNoticeDismissal(JSON.stringify(internetMessage), 'internet')
  const deviceStatusNotice = useNoticeDismissal(JSON.stringify(discovery.monitorError ?? null), 'device-status')
  const showSpeedError = !isDummy && !!speedTest?.lastError
  const showInternetError = !isDummy && !!internetMessage && !internetNotice.dismissed
  const showDeviceStatusError = !isDummy && !!discovery.monitorError && !deviceStatusNotice.dismissed

  return (
    <>
      <section className="intro">
        <div>
          <div className="network-title">
            <span className="internet-status-dot" data-state={internetState} role="status" title={internetLabel}>
              <span className="sr-only">{internetLabel}</span>
            </span>
            <h1>{isDummy ? 'Dummy network' : discovery.snapshot?.networkName ?? 'Actual network'}</h1>
          </div>
          <p>A clearer picture of everything on your home network.</p>
        </div>
        {!isDummy && showScanControls && (
          <div className="scan-action">
            <div className="discovery-status">
              {discovery.scanning
                ? <ScanProgress />
                : <span role="status">{discovery.snapshot ? `Last scanned ${new Date(discovery.snapshot.scannedAt).toLocaleString()}` : 'Scans only run when requested.'}</span>}
            </div>
            <button type="button" className="discovery-button" disabled={discovery.loading || discovery.scanning || !discovery.canScan} onClick={discovery.scan}>
              {discovery.loading ? 'Loading saved devices...' : discovery.scanning ? 'Detecting devices...' : 'Detect devices'}
            </button>
          </div>
        )}
        {!isDummy && !showScanControls && speedTest && <SpeedTestAction speedTest={speedTest} />}
        {peopleAction}
      </section>

      {(showSpeedError || showInternetError || showDeviceStatusError || (!notice.dismissed && (isDummy || !discovery.loading))) && <div className="scan-notice" role={showSpeedError || showInternetError || showDeviceStatusError ? 'alert' : undefined}>
        <CircleHelp size={17} />
        {showSpeedError
          ? <p><strong>Speed test failed:</strong> {speedTest?.lastError} Previous measurements are unchanged. Automatic retry is scheduled.</p>
          : showInternetError
          ? <p><strong>Internet check:</strong> {internetMessage}</p>
          : showDeviceStatusError
          ? <p>{discovery.monitorError}</p>
          : isDummy
          ? <p><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</p>
          : <p><strong>{discovery.snapshot ? 'Showing saved devices.' : 'No scan yet.'}</strong> Results may be incomplete, out of date, or from a different network; scan to check the current network.</p>}
        <button
          type="button"
          className="dismiss-scan-notice"
          aria-label={showSpeedError ? 'Dismiss speed test error' : showInternetError ? 'Dismiss internet check error' : showDeviceStatusError ? 'Dismiss device status check error' : 'Dismiss scan notice'}
          onClick={showSpeedError ? speedTest?.dismissError : showInternetError ? internetNotice.dismiss : showDeviceStatusError ? deviceStatusNotice.dismiss : notice.dismiss}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>}
      {notice.error && <p className="storage-notice" role="alert">{notice.error}</p>}
      {!isDummy && internetNotice.error && <p className="storage-notice" role="alert">{internetNotice.error}</p>}
      {!isDummy && deviceStatusNotice.error && <p className="storage-notice" role="alert">{deviceStatusNotice.error}</p>}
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
