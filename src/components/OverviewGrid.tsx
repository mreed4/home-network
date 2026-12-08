import { Network, Radio, Wifi } from 'lucide-react'
import type { Device } from '../data/devices'

type OverviewGridProps = {
  devices: readonly Device[]
}

function OverviewGrid({ devices }: OverviewGridProps) {
  const onlineCount = devices.filter((device) => device.status === 'Online').length
  const cards = [
    { label: 'TOTAL DEVICES', count: devices.length, icon: Network, footer: 'In this sample network', showStatus: true, muted: false },
    { label: 'ONLINE NOW', count: onlineCount, icon: Radio, footer: 'Ready and connected', showStatus: false, muted: false },
    { label: 'OFFLINE', count: devices.length - onlineCount, icon: Wifi, footer: 'Not currently connected', showStatus: false, muted: true },
  ]

  return (
    <section className="overview-grid" aria-label="Network summary">
      {cards.map(({ label, count, icon: Icon, footer, showStatus, muted }) => (
        <div className="summary-card" key={label}>
          <div className="card-label">{label} <span className={muted ? 'small-icon muted-icon' : 'small-icon'}><Icon size={16} /></span></div>
          <div className="stat-number">{count.toString().padStart(2, '0')}<span> devices</span></div>
          <div className="stat-footer">{showStatus && <><span className="status-dot" /> </>}{footer}</div>
        </div>
      ))}
    </section>
  )
}

export default OverviewGrid
