import { Network, Radio, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function OverviewGrid() {
  const { devices, selectedNetwork, discovery } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const onlineCount = devices.filter((device) => device.status === 'Online').length
  const notSeenCount = devices.filter((device) => device.status === 'Not seen').length
  const cards = [
    { label: 'TOTAL DEVICES', count: devices.length, icon: Network, footer: isDummy ? 'In this sample network' : discovery.snapshot ? 'From the last scan' : 'No scan yet', showStatus: isDummy, muted: false },
    { label: isDummy ? 'ONLINE NOW' : 'REPLIED', count: onlineCount, icon: Radio, footer: isDummy ? 'Ready and connected' : 'Replied to the last scan', showStatus: false, muted: false },
    { label: isDummy ? 'OFFLINE' : 'NOT SEEN', count: isDummy ? devices.length - onlineCount : notSeenCount, icon: Wifi, footer: isDummy ? 'Not currently connected' : 'Not found in the last scan', showStatus: false, muted: true },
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
