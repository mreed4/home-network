import { useEffect, useState } from 'react'
import { ArrowUpRight, Globe, Router, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups, statusLabels } from '../data/devices'
import useInternetStatus from '../hooks/useInternetStatus'
import NetworkItem from './NetworkItem'

function NetworkMap() {
  const { devices, discovery, selectedNetwork, eventLog } = useNetworkContext()
  const addEvents = eventLog.addEvents
  const isDummy = selectedNetwork === 'dummy'
  const [showDevices, setShowDevices] = useState(false)
  const [networkConnected, setNetworkConnected] = useState(() => navigator.onLine !== false)

  useEffect(() => {
    let lastConnected = navigator.onLine !== false
    const updateConnection = () => {
      const connected = navigator.onLine !== false
      if (connected === lastConnected) return
      lastConnected = connected
      setNetworkConnected(connected)
      if (!isDummy) addEvents([{
        source: 'live', level: connected ? 'info' : 'warning', networkKey: null, networkName: null,
        message: connected ? 'Browser reports a network connection is available.' : 'Browser reports no network connection.',
      }])
    }
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    setNetworkConnected(navigator.onLine !== false)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [isDummy, addEvents])

  const internetStatus = useInternetStatus(!isDummy && networkConnected, addEvents)
  const internetState = isDummy ? 'sample' : !networkConnected ? 'unreachable' : internetStatus.state
  const internetLabel = !isDummy && !networkConnected ? 'Network offline' : {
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
    <section className="network-section" aria-labelledby="network-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">THE BIG PICTURE</div>
          <h2 id="network-title">Your network, mapped out</h2>
          <p>A simple view of the devices online in the last scan.</p>
        </div>
        <button type="button" className="router-toggle map-device-toggle" role="switch" aria-checked={showDevices} aria-controls="network-map" onClick={() => setShowDevices((shown) => !shown)}>
          <span className="router-toggle-track" aria-hidden="true"><span /></span>
          Show devices
        </button>
      </div>
      <div className="network-card">
        <div id="network-map" className="network-map" data-flow={networkConnected ? 'active' : 'stopped'}>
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
              <div className={`group-nodes${showDevices ? ' individual-nodes' : ''}`}>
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
