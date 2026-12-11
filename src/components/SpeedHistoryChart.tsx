import { useEffect, useRef } from 'react'
import { averageSpeed } from '../data/speedHistory'
import type { SpeedMetric, SpeedSample } from '../data/speedHistory'

type Props = {
  samples: readonly SpeedSample[]
  metric: SpeedMetric
}

function SpeedHistoryChart({ samples, metric }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const latestId = samples.at(-1)?.id
  useEffect(() => {
    const element = scroller.current
    if (!element) return
    const scrollToLatest = () => { element.scrollLeft = 0 }
    const observer = new ResizeObserver(scrollToLatest)
    observer.observe(element)
    scrollToLatest()
    return () => observer.disconnect()
  }, [latestId, metric])
  const label = metric === 'latencyMs' ? 'Latency' : metric === 'downloadMbps' ? 'Download' : 'Upload'
  const unit = metric === 'latencyMs' ? 'ms' : 'Mbps'
  const measurements = samples.flatMap((sample) => {
    const value = sample[metric]
    return value === undefined ? [] : [{ sample, value }]
  }).reverse()
  const average = averageSpeed(samples, metric)
  if (measurements.length === 0 || average === null) return <p className="empty-state">
    {metric === 'latencyMs' ? 'No latency readings yet. New tests will record latency.' : 'Your first completed test will appear here. Each bar is one measurement.'}
  </p>
  const maximum = Math.max(...measurements.map(({ value }) => value)) || 1

  return (
    <figure className="speed-chart" aria-label={`${label} history, bars scaled to the largest recorded value`}>
      <div className="speed-chart-plot">
        <div className="speed-chart-scroll" ref={scroller}>
          <ol className="speed-bars" data-metric={metric} aria-label={`${label}${metric === 'latencyMs' ? '' : ' speed'} measurements, newest to oldest`}>
            {measurements.map(({ sample, value }) => {
              const date = new Date(sample.measuredAt)
              const description = `${date.toLocaleString()}: ${value.toFixed(1)} ${unit} ${label.toLowerCase()}`
              return (
                <li key={sample.id} className="speed-bar-item" tabIndex={0} aria-label={description} title={description}>
                  <div className="speed-bar-track" aria-hidden="true">
                    <span className="speed-bar" style={{ height: `${value / maximum * 100}%` }} />
                  </div>
                  <time className="sr-only" dateTime={sample.measuredAt}>{date.toLocaleString()}</time>
                </li>
              )
            })}
          </ol>
        </div>
        <div className="speed-chart-average">
          <div className="speed-average-line" style={{ top: `${(1 - average / maximum) * 100}%` }}>
            <span className="speed-average-label">Average: {average.toFixed(1)} {unit}</span>
          </div>
        </div>
      </div>
    </figure>
  )
}

export default SpeedHistoryChart
