import { useState } from 'react'
import { Search } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups, isDeviceCategory, isLikelyRouter, statusLabels } from '../data/devices'
import type { Status } from '../data/devices'

function DevicesSection() {
  const { devices, people, assignments, assignDevice, canAssign, canSetCategory, setDeviceCategory, showRouter, toggleRouter, selectedNetwork } = useNetworkContext()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'All' | Status>('All')
  const filteredDevices = devices.filter((device) => {
    const matchesStatus = filter === 'All' || device.status === filter
    const assignedPerson = people.find((person) => person.id === assignments[device.id])?.name ?? 'unassigned'
    const text = `${device.name} ${device.description} ${device.category} ${device.ip} ${device.mac ? `MAC ${device.mac}` : ''} ${assignedPerson} ${isLikelyRouter(device.ip) ? 'likely router' : ''}`.toLowerCase()
    return matchesStatus && text.includes(query.trim().toLowerCase())
  })

  return (
    <section className="devices-section" aria-labelledby="devices-title">
      <div className="section-heading device-heading">
        <div>
          <div className="eyebrow">THE FULL LIST</div>
          <h2 id="devices-title">Meet your devices <span className="device-count">{devices.length}</span></h2>
          <p>All the familiar faces on your network, in one place.</p>
        </div>
        <div className="device-heading-actions">
          <div className="search-wrap">
            <Search size={17} />
            <label className="sr-only" htmlFor="device-search">Search devices</label>
            <input
              id="device-search"
              placeholder="Search devices..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {selectedNetwork === 'actual' && <button type="button" className="router-toggle" role="switch" aria-checked={showRouter} onClick={toggleRouter}>
            <span className="router-toggle-track" aria-hidden="true"><span /></span>
            Show likely router
          </button>}
        </div>
      </div>
      <div className="device-panel">
        <div className="table-controls">
          <div className="filters" aria-label="Filter devices by status">
            {(['All', 'Online', 'Unknown', 'Not seen'] as const).map((value) => (
              <button
                type="button"
                className={filter === value ? 'active' : ''}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                key={value}
              >
                {value === 'All' ? 'All devices' : statusLabels[value]}
              </button>
            ))}
          </div>
          <span className="results-count">{filteredDevices.length} {filteredDevices.length === 1 ? 'device' : 'devices'}</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>DEVICE</th><th>IP / MAC ADDRESSES</th><th>TYPE</th><th>PERSON</th><th>STATUS</th></tr></thead>
            <tbody>
              {filteredDevices.map(({ id, name, description, ip, mac, category, status, isNew, icon: Icon }) => (
                <tr key={id}>
                  <td>
                    <div className="device-name">
                      <span className="device-icon"><Icon size={19} /></span>
                      <span>
                        <span className="device-name-heading">
                          <strong>{name}</strong>
                          {isLikelyRouter(ip) && <span className="device-badge">Likely router</span>}
                          {isNew && <span className="device-badge">New</span>}
                        </span>
                        <small>{description}</small>
                      </span>
                    </div>
                  </td>
                  <td className="ip-address">{ip}{mac && <small className="mac-address">MAC {mac}</small>}</td>
                  <td>
                    <label className="sr-only" htmlFor={`type-${id}`}>Device type for {name}</label>
                    <select
                      id={`type-${id}`}
                      className="person-select"
                      value={category}
                      disabled={!canSetCategory}
                      onChange={(event) => {
                        const value = event.currentTarget.value
                        if (!isDeviceCategory(value)) throw new Error(`Unknown device type: ${value}`)
                        setDeviceCategory(id, value)
                      }}
                    >
                      {deviceGroups.map((group) => <option value={group.name} key={group.name}>{group.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`person-${id}`}>Assign {name} to a person</label>
                    <select
                      id={`person-${id}`}
                      className="person-select"
                      value={assignments[id] ?? ''}
                      disabled={!canAssign}
                      onChange={(event) => assignDevice(id, event.currentTarget.value || null)}
                    >
                      <option value="">Unassigned</option>
                      {assignments[id] && !people.some((person) => person.id === assignments[id]) && (
                        <option value={assignments[id] ?? ''}>Unavailable person</option>
                      )}
                      {people.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
                    </select>
                  </td>
                  <td><span className={`status ${status.toLowerCase().replace(' ', '-')}`}><span />{statusLabels[status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredDevices.length === 0 && (
          <div className="empty-state">
            {devices.length === 0
              ? showRouter ? 'No devices available on this network.' : 'No visible devices on this network.'
              : 'No devices match your search and filter.'}
          </div>
        )}
      </div>
    </section>
  )
}

export default DevicesSection
