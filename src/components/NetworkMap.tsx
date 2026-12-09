import { ArrowUpRight, Globe, Router, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups } from '../data/devices'
import useInternetStatus from '../hooks/useInternetStatus'

function NetworkMap() {
  const { devices, discovery, selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const internetStatus = useInternetStatus(!isDummy)
  const internetState = isDummy ? 'sample' : internetStatus.state
  const internetLabel = {
    sample: 'Sample only',
    checking: 'Checking...',
    reachable: 'Reachable',
    unreachable: 'Unreachable',
    unknown: 'Check unavailable',
  }[internetState]
  const groups = deviceGroups
    .map((group) => ({ ...group, count: devices.filter((device) => device.category === group.name).length }))
    .filter((group) => group.count > 0)
  return (
    <section className="network-card" aria-labelledby="network-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id="network-title">Your network, mapped out</h2>
          <p>A simple view of the devices that make your house a home.</p>
        </div>
        <span className="section-tag">{isDummy ? 'SAMPLE NETWORK' : discovery.snapshot ? 'LAST SCAN' : 'NOT SCANNED'}</span>
      </div>
      <div className="network-map">
        <div className={`internet-node internet-${internetState}`}>
          <span className="internet-icon" aria-hidden="true">
            <Globe size={24} />
            {internetState === 'unreachable' && <span className="internet-disconnected"><X size={12} /></span>}
          </span>
          <div>
            <strong>Internet</strong>
            <small role="status" title={internetState === 'unreachable' ? 'The connectivity endpoint may be blocked or unavailable.' : undefined}>{internetLabel}</small>
          </div>
        </div>
        <div className={`internet-link internet-link-${internetState}`} aria-hidden="true" />
        <div className="router-node">
          <span className="router-icon"><Router size={25} /></span>
          <div><strong>{isDummy ? 'Sample network' : 'Network scan'}</strong><small>{isDummy ? 'Example devices' : discovery.snapshot ? 'Last scan results' : 'No scan yet'}</small></div>
        </div>
        {groups.length > 0 && (
          <>
            <div className="map-connector" aria-hidden="true"><span /></div>
            <div className="group-nodes">
              {groups.map(({ name, icon: Icon, className, count }) => (
                <div className="group-node" key={name}>
                  <span className={`group-icon ${className}`}><Icon size={20} /></span>
                  <div><strong>{name}</strong><small>{count} {count === 1 ? 'device' : 'devices'}</small></div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {!isDummy && internetStatus.error && <p className="internet-error-notice" role="alert">Internet check: {internetStatus.error}</p>}
      {!isDummy && internetState === 'unreachable' && <p className="internet-error-notice">Internet access or the connectivity endpoint may be blocked.</p>}
      <div className="map-caption">
        <span>Network visualization</span>
        <span>{isDummy ? 'Based on sample devices' : discovery.snapshot ? 'Based on the last scan' : 'No scan results yet'} <ArrowUpRight size={14} /></span>
      </div>
    </section>
  )
}

export default NetworkMap
