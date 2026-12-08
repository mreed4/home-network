import { Network, Radio, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function OverviewGrid() {
  const { devices, selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const onlineCount = devices.filter((device) => device.status === 'Online').length
  const cards = [
    { label: 'TOTAL DEVICES', count: devices.length, icon: Network, footer: isDummy ? 'In this sample network' : 'No network connected', showStatus: isDummy, muted: false },
    { label: 'ONLINE NOW', count: onlineCount, icon: Radio, footer: isDummy ? 'Ready and connected' : 'No devices available', showStatus: false, muted: false },
    { label: 'OFFLINE', count: devices.length - onlineCount, icon: Wifi, footer: isDummy ? 'Not currently connected' : 'No devices available', showStatus: false, muted: true },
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
