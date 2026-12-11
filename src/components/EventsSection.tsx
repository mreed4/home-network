import { useNetworkContext } from '../contexts/NetworkContext'
import { eventLimit } from '../data/networkEvents'

function EventsSection({ idPrefix = '' }: { idPrefix?: string }) {
  const { eventLog, selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const entries = eventLog.entries.filter((event) => eventLog.showLive || event.source !== 'live').slice().reverse()

  return (
    <section className="events-section" aria-labelledby={`${idPrefix}events-title`}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">NETWORK ACTIVITY</div>
          <h2 id={`${idPrefix}events-title`}>Events</h2>
          <p>Scan activity and observed connection changes, newest first.</p>
        </div>
        {!isDummy && (
          <button type="button" className="router-toggle" role="switch" aria-checked={eventLog.showLive} onClick={eventLog.toggleLive}>
            <span className="router-toggle-track" aria-hidden="true"><span /></span>
            Show live events
          </button>
        )}
      </div>
      {isDummy
        ? <p className="empty-state">Events are recorded only for the Actual network. Demo activity is not logged.</p>
        : <div className="events-panel" role="region" aria-label="Network events" tabIndex={entries.length > 0 ? 0 : undefined}>
          {entries.length === 0
            ? <p className="empty-state">{eventLog.entries.length > 0 ? 'No events match this filter.' : 'No events yet. Run a scan or wait for a connectivity check.'}</p>
            : <ol className="event-list">
              {entries.map((event) => (
                <li key={event.id} className={`event-row event-${event.level}`}>
                  <time dateTime={event.timestamp}>{new Date(event.timestamp).toLocaleString()}</time>
                  <div className="event-content">
                    <div className="event-labels">
                      <span className="event-source">{event.source === 'live' ? 'Live connection' : 'Activity'}</span>
                      <span>{event.level === 'info' ? 'Info' : event.level === 'warning' ? 'Warning' : 'Error'}</span>
                      <span>{event.networkName ?? event.networkKey ?? 'Current connection'}</span>
                    </div>
                    <p>{event.message}</p>
                  </div>
                </li>
              ))}
            </ol>}
        </div>}
      <div className="events-footnotes">
        <p>
          Router events unavailable: no router API or event feed is connected.
          Live events reflect this browser's connection and the internet endpoint checked about once a minute,
          not router traffic or proof that the last scanned network is reachable.
        </p>
        {!isDummy && <p>
          {entries.length} shown / {eventLog.entries.length} recorded.
          {' '}The latest {eventLimit} events are kept in this browser.
          {' '}Device changes are observed between requested scans, not continuously.
          {' '}Hiding live events filters the view without stopping collection. No events are collected while the app is closed.
        </p>}
      </div>
    </section>
  )
}

export default EventsSection
