import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Pencil, Search, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups, isDeviceCategory, isRouter, statusLabels } from '../data/devices'
import type { Status } from '../data/devices'

function DevicesSection() {
  const { devices, people, assignments, assignDevice, canAssign, canSetCategory, setDeviceCategory, canRenameDevice, renameDevice, showRouter, toggleRouter, selectedNetwork } = useNetworkContext()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'All' | Status>('All')
  const [editing, setEditing] = useState<{ id: string; name: string; error: string | null } | null>(null)
  const renameButtons = useRef(new Map<string, HTMLButtonElement>())
  const returnFocus = useRef<string | null>(null)

  useEffect(() => {
    if (editing === null && returnFocus.current !== null) {
      renameButtons.current.get(returnFocus.current)?.focus()
      returnFocus.current = null
    }
  }, [editing])

  function closeEditor() {
    returnFocus.current = editing?.id ?? null
    setEditing(null)
  }

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return
    const name = editing.name.trim()
    if (name.length > 80 || /[\x00-\x1f\x7f]/.test(name)) {
      setEditing({ ...editing, error: 'Use up to 80 characters without control characters.' })
      return
    }
    renameDevice(editing.id, name || null)
    closeEditor()
  }

  const filteredDevices = devices.filter((device) => {
    const matchesStatus = filter === 'All' || device.status === filter
    const assignedPerson = people.find((person) => person.id === assignments[device.id])?.name ?? 'unassigned'
    const text = `${device.name} ${device.originalName ?? ''} ${device.description} ${device.category} ${device.ip} ${device.mac ? `MAC ${device.mac}` : ''} ${assignedPerson} ${isRouter(device.ip) ? 'router' : ''}`.toLowerCase()
    return matchesStatus && text.includes(query.trim().toLowerCase())
  })
  const editingVisible = editing !== null && filteredDevices.some((device) => device.id === editing.id)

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
            Show router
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
              {filteredDevices.map(({ id, name, originalName, description, ip, mac, category, status, isNew, icon: Icon }) => (
                <tr key={id}>
                  <td>
                    <div className="device-name">
                      <span className="device-icon"><Icon size={19} /></span>
                      <div>
                        <div className={`device-name-heading${editing?.id === id ? ' is-editing' : ''}`}>
                          <strong>{name}</strong>
                          {isRouter(ip) && <span className="device-badge" title="Based on IP address; not a confirmed gateway">Router</span>}
                          {isNew && <span className="device-badge">New</span>}
                          <button type="button" className="rename-device-button" ref={(button) => {
                            if (button) renameButtons.current.set(id, button)
                            else renameButtons.current.delete(id)
                          }} disabled={!canRenameDevice || editingVisible} onClick={() => setEditing({ id, name, error: null })} aria-label={`Rename ${name}`} title="Rename device"><Pencil size={14} aria-hidden="true" /></button>
                          {editing?.id === id && <form className="rename-device-form" onSubmit={saveName}>
                              <label className="sr-only" htmlFor={`name-${id}`}>Custom name for {originalName ?? name}</label>
                              <input id={`name-${id}`} value={editing.name} maxLength={80} placeholder="Use original name" onChange={(event) => setEditing({ ...editing, name: event.target.value, error: null })} onKeyDown={(event) => {
                                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                                  event.preventDefault()
                                  closeEditor()
                                }
                              }} aria-describedby={`name-hint-${id}${editing.error ? ` name-error-${id}` : ''}`} disabled={!canRenameDevice} autoFocus />
                              <button type="submit" className="rename-device-save" disabled={!canRenameDevice} aria-label="Save device name" title="Save name (Enter)"><Check size={16} aria-hidden="true" /></button>
                              <button type="button" onClick={closeEditor} aria-label="Cancel renaming" title="Cancel (Esc)"><X size={16} aria-hidden="true" /></button>
                              {isRouter(ip) && <span className="device-badge" title="Based on IP address; not a confirmed gateway">Router</span>}
                              {isNew && <span className="device-badge">New</span>}
                            </form>}
                        </div>
                        {originalName && originalName !== name && <small>Original: {originalName}</small>}
                        {description && <small>{description}</small>}
                        {editing?.id === id && <span className="sr-only" id={`name-hint-${id}`}>Original: {originalName ?? name}. Leave blank to restore the original name.</span>}
                        {editing?.id === id && editing.error && <small className="rename-device-error" id={`name-error-${id}`} role="alert">{editing.error}</small>}
                      </div>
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
