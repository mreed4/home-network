import { useState } from 'react'
import { Network, Search, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import type { Status } from '../data/devices'

function DevicesSection() {
  const { devices, people, assignments, assignDevice, selectedNetwork } = useNetworkContext()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'All' | Status>('All')
  const filteredDevices = devices.filter((device) => {
    const matchesStatus = filter === 'All' || device.status === filter
    const assignedPerson = people.find((person) => person.id === assignments[device.id])?.name ?? 'unassigned'
    const text = `${device.name} ${device.description} ${device.category} ${device.ip} ${device.connection} ${assignedPerson}`.toLowerCase()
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
      </div>
      <div className="device-panel">
        <div className="table-controls">
          <div className="filters" aria-label="Filter devices by status">
            {(selectedNetwork === 'dummy'
              ? ['All', 'Online', 'Offline'] as const
              : ['All', 'Online', 'Unknown', 'Not seen'] as const).map((value) => (
              <button
                type="button"
                className={filter === value ? 'active' : ''}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                key={value}
              >
                {value === 'All' ? 'All devices' : value === 'Online' && selectedNetwork === 'actual' ? 'Replied' : value}
              </button>
            ))}
          </div>
          <span className="results-count">{filteredDevices.length} {filteredDevices.length === 1 ? 'device' : 'devices'}</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>DEVICE</th><th>IP ADDRESS</th><th>CONNECTION</th><th>PERSON</th><th>STATUS</th></tr></thead>
            <tbody>
              {filteredDevices.map(({ id, name, description, ip, connection, status, icon: Icon }) => (
                <tr key={id}>
                  <td>
                    <div className="device-name">
                      <span className="device-icon"><Icon size={19} /></span>
                      <span><strong>{name}</strong><small>{description}</small></span>
                    </div>
                  </td>
                  <td className="ip-address">{ip}</td>
                  <td><span className="connection">{connection === 'Wi-Fi' ? <Wifi size={15} /> : connection === 'Ethernet' ? <Network size={15} /> : null}{connection}</span></td>
                  <td>
                    {people.length === 0 ? 'Unassigned' : (
                      <>
                        <label className="sr-only" htmlFor={`person-${id}`}>Assign {name} to a person</label>
                        <select
                          id={`person-${id}`}
                          className="person-select"
                          value={assignments[id] ?? ''}
                          onChange={(event) => assignDevice(id, event.currentTarget.value || null)}
                        >
                          <option value="">Unassigned</option>
                          {people.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
                        </select>
                      </>
                    )}
                  </td>
                  <td><span className={`status ${status.toLowerCase().replace(' ', '-')}`}><span />{status === 'Online' && selectedNetwork === 'actual' ? 'Replied' : status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredDevices.length === 0 && (
          <div className="empty-state">
            {devices.length === 0 ? 'No devices available on this network.' : 'No devices match your search and filter.'}
          </div>
        )}
      </div>
    </section>
  )
}

export default DevicesSection
