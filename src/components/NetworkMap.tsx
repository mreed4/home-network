import { useState } from 'react'
import { ArrowUpRight, Globe, Router, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups, statusLabels } from '../data/devices'
import type useInternetStatus from '../hooks/useInternetStatus'
import type useDemoInternet from '../hooks/useDemoInternet'
import NetworkItem from './NetworkItem'

function NetworkMap({ internetStatus, demoInternet, idPrefix = '' }: { internetStatus: ReturnType<typeof useInternetStatus>; demoInternet: ReturnType<typeof useDemoInternet>; idPrefix?: string }) {
  const { devices, discovery, selectedNetwork, viewedNetwork, isViewingCurrent } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'
  const isHistorical = !isDummy && !!viewedNetwork && !isViewingCurrent
  const [showDevices, setShowDevices] = useState(false)
  const networkConnected = isDummy ? demoInternet.connected : internetStatus.networkConnected
  const internetState = isDummy ? networkConnected ? 'sample' : 'unreachable' : !networkConnected ? 'unreachable' : internetStatus.state
  const internetLabel = isDummy && !networkConnected ? 'Simulated outage' : !isDummy && !networkConnected ? 'Network offline' : {
    sample: 'Sample only',
    checking: 'Checking...',
    reachable: 'Reachable',
    unreachable: 'Unreachable',
    unknown: 'Check unavailable',
  }[internetState]
  const groups = deviceGroups
    .map((group) => ({ ...group, devices: devices.filter((device) => device.category === group.name && device.status === 'Online') }))
    .filter((group) => group.devices.length > 0)
  return (
    <section className="network-section" aria-labelledby={`${idPrefix}network-title`}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id={`${idPrefix}network-title`}>Your network, mapped out</h2>
          <p>A simple view of devices last observed online.</p>
        </div>
        <div className="map-toggles">
          {isDummy && <button type="button" className="router-toggle" role="switch" aria-checked={demoInternet.connected} aria-controls={`${idPrefix}network-map`} onClick={demoInternet.toggle}>
            <span className="router-toggle-track" aria-hidden="true"><span /></span>
            Demo internet
          </button>}
          <button type="button" className="router-toggle" role="switch" aria-checked={showDevices} aria-controls={`${idPrefix}network-map`} onClick={() => setShowDevices((shown) => !shown)}>
            <span className="router-toggle-track" aria-hidden="true"><span /></span>
            Show devices
          </button>
        </div>
      </div>
      <div className="network-card">
        <div id={`${idPrefix}network-map`} className="network-map" data-flow={!isHistorical && networkConnected && internetState !== 'unreachable' ? 'active' : 'stopped'}>
          <NetworkItem
            className={`internet-node internet-${internetState}`}
            iconClassName="internet-icon"
            icon={<>
              <Globe size={25} />
              {internetState === 'unreachable' && <span className="internet-disconnected"><X size={12} /></span>}
            </>}
            label="Internet"
            description={<span role="status" title={internetState === 'unreachable' ? isDummy ? 'This outage is simulated.' : networkConnected ? 'The connectivity endpoint may be blocked or unavailable.' : 'Your browser reports no network connection.' : undefined}>{internetLabel}</span>}
          />
          <div className={`internet-link internet-link-${internetState}`} aria-hidden="true" />
          <NetworkItem
            className="router-node"
            iconClassName="router-icon"
            icon={<Router size={25} />}
            label={isDummy ? 'Sample network' : viewedNetwork?.name ?? discovery.snapshot?.networkName ?? 'Network scan'}
            description={isDummy ? 'Example devices' : !networkConnected ? 'No network connection' : discovery.snapshot ? 'Saved devices' : 'No scan yet'}
          />
          {groups.length > 0 && (
            <>
              <div className="map-connector" aria-hidden="true" />
              <div className={`group-nodes${showDevices ? ' individual-nodes' : ''}`}>
                <span className="network-flow-glow" aria-hidden="true" />
                {groups.map(({ name, icon: Icon, className, devices: members }) => showDevices ? (
                  <div key={name} className="map-device-group" role="group" aria-label={`${name} devices`}>
                    <h3>{name} <span>({members.length})</span></h3>
                    {members.map((device) => (
                      <NetworkItem
                        key={device.id}
                        className="group-node map-device-node"
                        iconClassName={className}
                        icon={<device.icon size={25} />}
                        label={device.name}
                        description={<>{device.ip}<span>{statusLabels[device.status]}</span></>}
                      />
                    ))}
                  </div>
                ) : (
                  <NetworkItem
                    key={name}
                    className="group-node"
                    iconClassName={className}
                    icon={<Icon size={25} />}
                    label={name}
                    description={`${members.length} ${members.length === 1 ? 'device' : 'devices'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      {!isDummy && !networkConnected && <p className="internet-error-notice">Your browser reports no network connection. Saved scan results are still shown.</p>}
      <div className="map-caption">
        <span>Network visualization. Flow is illustrative, not actual data speeds.</span>
        <span>{isDummy ? 'Based on sample devices' : discovery.snapshot ? 'Based on saved devices' : 'No scan results yet'} <ArrowUpRight size={14} /></span>
      </div>
    </section>
  )
}

export default NetworkMap
