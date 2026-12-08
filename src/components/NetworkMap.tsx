import { ArrowUpRight, Router } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups } from '../data/devices'

function NetworkMap() {
  const { devices, discovery } = useNetworkContext()
  return (
    <section className="network-card" aria-labelledby="network-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id="network-title">Your network, mapped out</h2>
          <p>A simple view of the devices that make your house a home.</p>
        </div>
        <span className="section-tag">{discovery.snapshot ? 'LAST SCAN' : 'NOT SCANNED'}</span>
      </div>
      <div className="network-map">
        <div className="router-node">
          <span className="router-icon"><Router size={25} /></span>
          <div><strong>Network scan</strong><small>{discovery.snapshot ? 'Last scan results' : 'No scan yet'}</small></div>
        </div>
        <div className="map-connector" aria-hidden="true"><span /></div>
        <div className="group-nodes">
          {[...deviceGroups, ...(devices.length > 0 ? [{ name: 'Other' as const, icon: Router, className: 'blue' }] : [])].map(({ name, icon: Icon, className }) => {
            const count = devices.filter((device) => device.category === name).length
            return (
              <div className="group-node" key={name}>
                <span className={`group-icon ${className}`}><Icon size={20} /></span>
                <div><strong>{name}</strong><small>{count} {count === 1 ? 'device' : 'devices'}</small></div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="map-caption">
        <span>Network visualization</span>
        <span>{discovery.snapshot ? 'Based on the last scan' : 'No scan results yet'} <ArrowUpRight size={14} /></span>
      </div>
    </section>
  )
}

export default NetworkMap
