import { ArrowUpRight, Router } from 'lucide-react'
import { deviceGroups } from '../data/devices'
import type { Device } from '../data/devices'

type NetworkMapProps = {
  devices: readonly Device[]
}

function NetworkMap({ devices }: NetworkMapProps) {
  return (
    <section className="network-card" aria-labelledby="network-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id="network-title">Your network, mapped out</h2>
          <p>A simple view of the devices that make your house a home.</p>
        </div>
        <span className="section-tag"><span className="status-dot" /> SAMPLE NETWORK</span>
      </div>
      <div className="network-map">
        <div className="router-node">
          <span className="router-icon"><Router size={25} /></span>
          <div><strong>Home router</strong><small>Sample network</small></div>
        </div>
        <div className="map-connector" aria-hidden="true"><span /></div>
        <div className="group-nodes">
          {deviceGroups.map(({ name, icon: Icon, className }) => {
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
        <span><span className="status-dot" /> Network visualization</span>
        <span>Based on sample devices <ArrowUpRight size={14} /></span>
      </div>
    </section>
  )
}

export default NetworkMap
