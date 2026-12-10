import { useEffect, useState } from 'react'
import { ArrowUpRight, Globe, Router, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups } from '../data/devices'
import useInternetStatus from '../hooks/useInternetStatus'
import NetworkItem from './NetworkItem'

function NetworkMap() {
  const { devices, discovery, selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const [networkConnected, setNetworkConnected] = useState(() => navigator.onLine !== false)

  useEffect(() => {
    const updateConnection = () => setNetworkConnected(navigator.onLine !== false)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    updateConnection()
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  const internetStatus = useInternetStatus(!isDummy && networkConnected)
  const internetState = isDummy ? 'sample' : !networkConnected ? 'unreachable' : internetStatus.state
  const internetLabel = !isDummy && !networkConnected ? 'Network offline' : {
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
    <section className="network-section" aria-labelledby="network-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id="network-title">Your network, mapped out</h2>
          <p>A simple view of the devices that make your house a home.</p>
        </div>
        <span className="section-tag">{isDummy ? 'SAMPLE NETWORK' : discovery.snapshot ? 'LAST SCAN' : 'NOT SCANNED'}</span>
      </div>
      <div className="network-card">
        <div className="network-map" data-flow={networkConnected ? 'active' : 'stopped'}>
          <NetworkItem
            className={`internet-node internet-${internetState}`}
            iconClassName="internet-icon"
            icon={<>
              <Globe size={25} />
              {internetState === 'unreachable' && <span className="internet-disconnected"><X size={12} /></span>}
            </>}
            label="Internet"
            description={<span role="status" title={internetState === 'unreachable' ? networkConnected ? 'The connectivity endpoint may be blocked or unavailable.' : 'Your browser reports no network connection.' : undefined}>{internetLabel}</span>}
          />
          <div className={`internet-link internet-link-${internetState}`} aria-hidden="true" />
          <NetworkItem
            className="router-node"
            iconClassName="router-icon"
            icon={<Router size={25} />}
            label={isDummy ? 'Sample network' : discovery.snapshot?.networkName ?? 'Network scan'}
            description={isDummy ? 'Example devices' : !networkConnected ? 'No network connection' : discovery.snapshot ? 'Last scan results' : 'No scan yet'}
          />
          {groups.length > 0 && (
            <>
              <div className="map-connector" aria-hidden="true" />
              <div className="group-nodes">
                {groups.map(({ name, icon: Icon, className, count }) => (
                  <NetworkItem
                    key={name}
                    className="group-node"
                    iconClassName={className}
                    icon={<Icon size={25} />}
                    label={name}
                    description={`${count} ${count === 1 ? 'device' : 'devices'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      {!isDummy && networkConnected && internetStatus.error && <p className="internet-error-notice" role="alert">Internet check: {internetStatus.error}</p>}
      {!isDummy && internetState === 'unreachable' && <p className="internet-error-notice">{networkConnected ? 'Internet access or the connectivity endpoint may be blocked.' : 'Your browser reports no network connection. Saved scan results are still shown.'}</p>}
      <div className="map-caption">
        <span>Network visualization</span>
        <span>{isDummy ? 'Based on sample devices' : discovery.snapshot ? 'Based on the last scan' : 'No scan results yet'} <ArrowUpRight size={14} /></span>
      </div>
    </section>
  )
}

export default NetworkMap
