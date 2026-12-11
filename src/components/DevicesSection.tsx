import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Pencil, Search, X } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { deviceGroups, isDeviceCategory, isRouter, statusLabels } from '../data/devices'
import type { Device, DeviceCategory, Status } from '../data/devices'

type DeviceFilter =
  | { kind: 'status'; value: Status }
  | { kind: 'person'; value: string }
  | { kind: 'category'; value: DeviceCategory }

type SortKey = 'name' | 'address' | 'category' | 'person' | 'status'
type DeviceSort = { key: SortKey; direction: 'ascending' | 'descending' }

const columns: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'DEVICE' },
  { key: 'address', label: 'IP / MAC ADDRESSES' },
  { key: 'category', label: 'TYPE' },
  { key: 'person', label: 'PERSON' },
  { key: 'status', label: 'STATUS' },
]

function DevicesSection({ idPrefix = '' }: { idPrefix?: string }) {
  const { devices, people, assignments, assignDevice, canAssign, canSetCategory, setDeviceCategory, canRenameDevice, renameDevice, showRouter } = useNetworkContext()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DeviceFilter | null>(null)
  const [sort, setSort] = useState<DeviceSort | null>(null)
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

  function personName(device: Device) {
    const personId = assignments[device.id]
    return personId ? people.find((person) => person.id === personId)?.name ?? 'Unavailable person' : 'Unassigned'
  }

  const unavailablePerson = devices.some((device) => {
    const personId = assignments[device.id]
    return personId && !people.some((person) => person.id === personId)
  })

  const filteredDevices = devices.filter((device) => {
    const assignedId = assignments[device.id]
    const matchesFilter = !filter ||
      (filter.kind === 'status' && device.status === filter.value) ||
      (filter.kind === 'category' && device.category === filter.value) ||
      (filter.kind === 'person' && (
        filter.value === 'unassigned' ? !assignedId :
          filter.value === 'unavailable' ? Boolean(assignedId && !people.some((person) => person.id === assignedId)) :
            filter.value === `person:${assignedId}`
      ))
    const assignedPerson = personName(device)
    const text = `${device.name} ${device.originalName ?? ''} ${device.description} ${device.category} ${device.ip} ${device.mac ? `MAC ${device.mac}` : ''} ${assignedPerson} ${isRouter(device.ip) ? 'router' : ''}`.toLowerCase()
    return matchesFilter && text.includes(query.trim().toLowerCase())
  })
  if (sort) {
    const sortValue = (device: Device) => {
      switch (sort.key) {
        case 'name': return device.name
        case 'address': return `${device.ip} ${device.mac ?? ''}`
        case 'category': return device.category
        case 'person': return personName(device)
        case 'status': return statusLabels[device.status]
      }
    }
    filteredDevices.sort((a, b) => sortValue(a).localeCompare(sortValue(b), undefined, { numeric: true, sensitivity: 'base' }) * (sort.direction === 'ascending' ? 1 : -1))
  }
  const editingVisible = editing !== null && filteredDevices.some((device) => device.id === editing.id)

  return (
    <section className="devices-section" aria-labelledby={`${idPrefix}devices-title`}>
      <div className="section-heading device-heading">
        <div>
          <div className="eyebrow">THE FULL LIST</div>
          <h2 id={`${idPrefix}devices-title`}>Device list <span className="device-count">{devices.length}</span></h2>
          <p>Search, filter, and manage the devices found on your network.</p>
        </div>
        <div className="device-heading-actions">
          <div className="search-wrap">
            <Search size={17} />
            <label className="sr-only" htmlFor={`${idPrefix}device-search`}>Search devices</label>
            <input
              id={`${idPrefix}device-search`}
              placeholder="Search devices..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
      </div>
      <div className="device-panel">
        <div className="table-controls">
          <div className="filters" role="group" aria-label="Filter devices">
            <div className="filter-field">
              <label htmlFor={`${idPrefix}filter-status`}>Status</label>
              <select id={`${idPrefix}filter-status`} value={filter?.kind === 'status' ? filter.value : ''} onChange={(event) => {
                const value = event.currentTarget.value
                if (!value) setFilter(null)
                else if (value === 'Online' || value === 'Unknown' || value === 'Not seen') setFilter({ kind: 'status', value })
                else throw new Error(`Unknown device status: ${value}`)
              }}>
                <option value="">All statuses</option>
                {(['Online', 'Not seen', 'Unknown'] as const).map((value) => <option value={value} key={value}>{statusLabels[value]}</option>)}
              </select>
            </div>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}filter-person`}>Person</label>
              <select id={`${idPrefix}filter-person`} value={filter?.kind === 'person' ? filter.value : ''} onChange={(event) => {
                const value = event.currentTarget.value
                setFilter(value ? { kind: 'person', value } : null)
              }}>
                <option value="">All people</option>
                <option value="unassigned">Unassigned</option>
                {(unavailablePerson || (filter?.kind === 'person' && filter.value === 'unavailable')) && <option value="unavailable">Unavailable person</option>}
                {people.map((person) => <option value={`person:${person.id}`} key={person.id}>{person.name}</option>)}
              </select>
            </div>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}filter-type`}>Device type</label>
              <select id={`${idPrefix}filter-type`} value={filter?.kind === 'category' ? filter.value : ''} onChange={(event) => {
                const value = event.currentTarget.value
                if (!value) setFilter(null)
                else if (isDeviceCategory(value)) setFilter({ kind: 'category', value })
                else throw new Error(`Unknown device type: ${value}`)
              }}>
                <option value="">All types</option>
                {deviceGroups.map((group) => <option value={group.name} key={group.name}>{group.name}</option>)}
              </select>
            </div>
            <button type="button" className="reset-filters" onClick={() => setFilter(null)} disabled={!filter}>Reset filters</button>
          </div>
          <span className="results-count">{filteredDevices.length} {filteredDevices.length === 1 ? 'device' : 'devices'}</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr>{columns.map(({ key, label }) => {
              const direction = sort?.key === key ? sort.direction : undefined
              const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown
              return <th key={key} scope="col" aria-sort={direction}>
                <button type="button" className="sort-header" onClick={() => setSort({
                  key,
                  direction: direction === 'ascending' ? 'descending' : 'ascending',
                })}>{label}<Icon size={12} aria-hidden="true" /></button>
              </th>
            })}</tr></thead>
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
                              <label className="sr-only" htmlFor={`${idPrefix}name-${id}`}>Custom name for {originalName ?? name}</label>
                              <input id={`${idPrefix}name-${id}`} value={editing.name} maxLength={80} placeholder="Use original name" onChange={(event) => setEditing({ ...editing, name: event.target.value, error: null })} onKeyDown={(event) => {
                                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                                  event.preventDefault()
                                  closeEditor()
                                }
                              }} aria-describedby={`${idPrefix}name-hint-${id}${editing.error ? ` ${idPrefix}name-error-${id}` : ''}`} disabled={!canRenameDevice} autoFocus />
                              <button type="submit" className="rename-device-save" disabled={!canRenameDevice} aria-label="Save device name" title="Save name (Enter)"><Check size={16} aria-hidden="true" /></button>
                              <button type="button" onClick={closeEditor} aria-label="Cancel renaming" title="Cancel (Esc)"><X size={16} aria-hidden="true" /></button>
                              {isRouter(ip) && <span className="device-badge" title="Based on IP address; not a confirmed gateway">Router</span>}
                              {isNew && <span className="device-badge">New</span>}
                            </form>}
                        </div>
                        {originalName && originalName !== name && <small>Original: {originalName}</small>}
                        {description && <small>{description}</small>}
                        {editing?.id === id && <span className="sr-only" id={`${idPrefix}name-hint-${id}`}>Original: {originalName ?? name}. Leave blank to restore the original name.</span>}
                        {editing?.id === id && editing.error && <small className="rename-device-error" id={`${idPrefix}name-error-${id}`} role="alert">{editing.error}</small>}
                      </div>
                    </div>
                  </td>
                  <td className="ip-address">{ip}{mac && <small className="mac-address">MAC {mac}</small>}</td>
                  <td>
                    <label className="sr-only" htmlFor={`${idPrefix}type-${id}`}>Device type for {name}</label>
                    <select
                      id={`${idPrefix}type-${id}`}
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
                    <label className="sr-only" htmlFor={`${idPrefix}person-${id}`}>Assign {name} to a person</label>
                    <select
                      id={`${idPrefix}person-${id}`}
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
      <p className="device-footnote">
        Online: responded to the latest check. Offline: not found in the last scan, but may still be connected.
        Unknown: we could not confirm whether it is online; it may not respond to checks.
        While the Actual network is open, previously detected devices are checked about once a minute and may show Online when they reconnect.
        Devices not yet detected need another scan.
      </p>
    </section>
  )
}

export default DevicesSection
