import type useSpeedHistory from '../hooks/useSpeedHistory'

type Props = {
  speedTest: Pick<ReturnType<typeof useSpeedHistory>, 'testing' | 'canRunManual' | 'nextManualCheckAt' | 'runManualTest'>
  idPrefix?: string
}

function SpeedTestAction({ speedTest, idPrefix = '' }: Props) {
  const statusId = `${idPrefix}manual-speed-status`
  return (
    <div className="scan-action">
      <div className="discovery-status">
        <span id={statusId} role="status">
          {speedTest.testing ? 'Measuring download, upload and latency...'
            : speedTest.canRunManual ? 'Manual tests: once every 15 minutes.'
              : `Next manual test: ${new Date(speedTest.nextManualCheckAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`}
        </span>
      </div>
      <button type="button" className="discovery-button" disabled={!speedTest.canRunManual} onClick={speedTest.runManualTest} aria-describedby={statusId}>
        {speedTest.testing ? 'Testing speed...' : 'Run speed test'}
      </button>
    </div>
  )
}

export default SpeedTestAction
