import { Network, Radio, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function OverviewGrid() {
  const { devices, discovery } = useNetworkContext()
  const onlineCount = devices.filter((device) => device.status === 'Online').length
  const notSeenCount = devices.filter((device) => device.status === 'Not seen').length
  const cards = [
    { label: 'TOTAL DEVICES', count: devices.length, icon: Network, footer: discovery.snapshot ? 'From the last scan' : 'No scan yet', muted: false },
    { label: 'REPLIED', count: onlineCount, icon: Radio, footer: 'Replied to the last scan', muted: false },
    { label: 'NOT SEEN', count: notSeenCount, icon: Wifi, footer: 'Not found in the last scan', muted: true },
  ]

  return (
    <section className="overview-grid" aria-label="Network summary">
      {cards.map(({ label, count, icon: Icon, footer, muted }) => (
        <div className="summary-card" key={label}>
          <div className="card-label">{label} <span className={muted ? 'small-icon muted-icon' : 'small-icon'}><Icon size={16} /></span></div>
          <div className="stat-number">{count.toString().padStart(2, '0')}<span> devices</span></div>
          <div className="stat-footer">{footer}</div>
        </div>
      ))}
    </section>
  )
}

export default OverviewGrid
