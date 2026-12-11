import { Network, Radio, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function OverviewGrid({ titleId = 'overview-devices-title' }: { titleId?: string }) {
  const { devices, discovery, selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const onlineCount = devices.filter((device) => device.status === 'Online').length
  const notSeenCount = devices.filter((device) => device.status === 'Not seen').length
  const cards = [
    { label: 'TOTAL DEVICES', count: devices.length, icon: Network, footer: isDummy ? 'Sample devices' : discovery.snapshot ? 'From the last scan' : 'No scan yet', muted: false },
    { label: 'ONLINE', count: onlineCount, icon: Radio, footer: isDummy ? 'Sample online devices' : 'Responded to the latest check', muted: false },
    { label: 'OFFLINE', count: notSeenCount, icon: Wifi, footer: isDummy ? 'Sample offline devices' : 'Not found in the last scan', muted: true },
  ]

  return (
    <section className="overview-section" aria-labelledby={titleId}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">YOUR NETWORK AT A GLANCE</div>
          <h2 id={titleId}>Devices</h2>
          <p>A quick look at your devices and their last known connection status.</p>
        </div>
      </div>
      <div className="overview-grid">
        {cards.map(({ label, count, icon: Icon, footer, muted }) => (
          <div className="summary-card" key={label}>
            <div className="card-label">{label} <span className={muted ? 'small-icon muted-icon' : 'small-icon'}><Icon size={16} /></span></div>
            <div className="stat-number">{count.toString().padStart(2, '0')}<span> devices</span></div>
            <div className="stat-footer">{footer}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default OverviewGrid
