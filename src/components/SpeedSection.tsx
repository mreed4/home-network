import { useState } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { averageSpeed, speedHistoryLimit } from '../data/speedHistory'
import type { SpeedMetric } from '../data/speedHistory'
import { internetProviders, isInternetProviderId } from '../data/internetProviders'
import type useSpeedHistory from '../hooks/useSpeedHistory'
import type useInternetProvider from '../hooks/useInternetProvider'
import SpeedHistoryChart from './SpeedHistoryChart'
import SpeedTestAction from './SpeedTestAction'
import useSlidingIndicator from '../hooks/useSlidingIndicator'

const metrics = [
  { value: 'downloadMbps', label: 'Download' },
  { value: 'uploadMbps', label: 'Upload' },
  { value: 'latencyMs', label: 'Latency' },
] as const

function SpeedSection({ history, internetProvider, idPrefix = '', showManualTest = false }: { history: ReturnType<typeof useSpeedHistory>; internetProvider: ReturnType<typeof useInternetProvider>; idPrefix?: string; showManualTest?: boolean }) {
  const { selectedNetwork, viewedNetwork, isViewingCurrent } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const isHistorical = !isDummy && !!viewedNetwork && !isViewingCurrent
  const [metric, setMetric] = useState<SpeedMetric>('downloadMbps')
  const metricSelectorRef = useSlidingIndicator(metric, !isDummy)
  const latest = history.samples.at(-1)
  const measurementCount = history.samples.filter((sample) => sample[metric] !== undefined).length
  const provider = internetProviders.find((option) => option.id === internetProvider.providerId)
  if (!provider) throw new Error(`Unknown internet provider: ${internetProvider.providerId}`)

  return (
    <section className="speed-section" aria-labelledby={`${idPrefix}speed-title`}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">CONNECTION PERFORMANCE</div>
          <h2 id={`${idPrefix}speed-title`}>Internet speed</h2>
          <p>{isHistorical ? 'Saved speed estimates. Connect to this network to run tests.' : 'Lightweight download, upload and latency estimates, automatically checked every hour.'}</p>
        </div>
        {!isDummy && showManualTest && <SpeedTestAction speedTest={history} idPrefix={idPrefix} />}
      </div>
      {isDummy ? <p className="empty-state">Speed tests run only on the Actual network. No tests or actual speed history are shown in Dummy mode.</p> : <>
        {history.storageError && <p className="storage-notice" role="alert">{history.storageError}</p>}
        {history.legacyImportError && <p className="storage-notice" role="alert">{history.legacyImportError}</p>}
        {history.canImportLegacy && <div className="storage-notice">
          Earlier speed history is unassigned. If it belongs to {viewedNetwork?.name ?? 'this network'}, import it here.{' '}
          <button type="button" onClick={history.importLegacyHistory}>Import earlier speed history</button>
        </div>}
        {internetProvider.error && <p className="storage-notice" role="alert">{internetProvider.error}</p>}
        <div className="speed-metrics">
          {(['downloadMbps', 'uploadMbps', 'latencyMs'] as const).map((key) => {
            const average = averageSpeed(history.samples, key)
            const reference = key === 'latencyMs' ? null : provider[key]
            const value = latest?.[key]
            const unit = key === 'latencyMs' ? 'ms' : 'Mbps'
            return (
              <article className="speed-metric" key={key}>
                <h3>{key === 'latencyMs' ? 'Most recent latency' : key === 'downloadMbps' ? 'Most recent download' : 'Most recent upload'}</h3>
                <p className="speed-value">{value === undefined ? '--' : value.toFixed(1)} <span>{unit}</span></p>
                {reference !== null && value !== undefined && <p className="speed-reference">{(value / reference * 100).toFixed(1)}% of {reference} Mbps reference</p>}
                {key === 'latencyMs' && <p className="speed-reference">{value === undefined ? 'Available after a new test.' : 'TCP connection; lower is better.'}</p>}
                <p className="speed-average">Average: {average === null ? '--' : average.toFixed(1)} {unit}{average !== null && reference !== null && ` (${(average / reference * 100).toFixed(1)}%)`}</p>
              </article>
            )
          })}
        </div>
        <div className="speed-history-heading">
          <label className="speed-metric-menu">
            <span>Metric</span>
            <select aria-label="Speed history metric" value={metric} onChange={(event) => {
              const selected = metrics.find((option) => option.value === event.currentTarget.value)
              if (!selected) throw new Error(`Unknown speed history metric: ${event.currentTarget.value}`)
              setMetric(selected.value)
            }}>
              {metrics.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <div ref={metricSelectorRef} className="speed-metric-selector" role="group" aria-label="Speed history metric">
            {metrics.map((option) => (
              <button key={option.value} type="button" aria-pressed={metric === option.value} onClick={() => setMetric(option.value)}>{option.label}</button>
            ))}
          </div>
        </div>
        <SpeedHistoryChart samples={history.samples} metric={metric} />
        <p className="speed-note">
          Average of {measurementCount} completed {measurementCount === 1 ? 'test' : 'tests'}.
          {' '}Latest {speedHistoryLimit} tests, newest on the left. Hover or focus a bar for its speed and time.
          {' '}<label className="speed-provider">Provider{' '}
            <select value={internetProvider.providerId} onChange={(event) => {
              const value = event.currentTarget.value
              if (!isInternetProviderId(value)) throw new Error(`Unknown internet provider: ${value}`)
              internetProvider.selectProvider(value)
            }}>
              {internetProviders.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </label>{' '}{provider.description}
          {' '}Other plans and locations vary; this may not match your plan. Our lightweight estimates can read low.
        </p>
        <p className="speed-note" role="status">
          {history.testing ? 'Measuring download, upload and latency...'
            : latest ? `Latest test: ${new Date(latest.measuredAt).toLocaleString()}.` : 'Waiting for the first automatic test.'}
          {!isHistorical && !history.testing && history.nextCheckAt > 0 && ` Next test: ${new Date(history.nextCheckAt).toLocaleString()}.`}
        </p>
        <details className="speed-note">
          <summary>Test details and {provider.name} sources</summary>
          <p>
            Most recent readings are from the latest completed test, not real-time measurements or continuous traffic.
            {' '}The {provider.name} reference is based on{' '}
            {provider.sources.map((source, index) => <span key={source.url}>{index > 0 && ' and '}<a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></span>)}.
            {' '}These are illustrative reference values, not a guarantee or a hard speed cap; measurements can exceed them.
            {' '}
            Each test uses curl and Cloudflare with up to 2.5 MB of test payload, plus protocol overhead.
            {' '}Automatic tests run hourly (about 60 MB/day); manual tests share a 15-minute cooldown with all tests.
            {' '}Testing at every manual opportunity can use about 10 MB/hour. Each manual attempt moves the next automatic test back one hour.
            {' '}Small, single-transfer tests include connection latency and can underreport fast links.
            {' '}Latency is TCP connection setup time for the download request, excluding DNS, not ICMP ping.
            {' '}It uses the same transfer without extra test traffic and can reflect a VPN or proxy.
            {' '}Older tests without latency are omitted from its chart and average.
            {' '}Cloudflare sees your public IP, but receives only synthetic test data.
            {' '}Measurements are saved per detected network and reflect this computer's route; a VPN can affect results.
            {' '}Tests continue on other dashboard tabs, stop starting when the app is closed, and do not run in Dummy mode.
          </p>
        </details>
      </>}
    </section>
  )
}

export default SpeedSection
