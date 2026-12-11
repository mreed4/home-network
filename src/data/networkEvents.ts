import type { DiscoverySnapshot } from './discoveredDevices'

export type EventDraft = {
  source: 'activity' | 'live'
  level: 'info' | 'warning' | 'error'
  message: string
  networkKey: string | null
  networkName: string | null
}

export type NetworkEvent = EventDraft & { id: string; timestamp: string }
export type SavedEvents = { entries: NetworkEvent[]; showLive: boolean }
export const eventLimit = 500
const storageKey = 'homefield-network-events'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isEvent(value: unknown): value is NetworkEvent {
  return isRecord(value) && typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp)) &&
    (value.source === 'activity' || value.source === 'live') &&
    (value.level === 'info' || value.level === 'warning' || value.level === 'error') &&
    typeof value.message === 'string' && value.message.length > 0 && value.message.length <= 1000 &&
    (value.networkKey === null || typeof value.networkKey === 'string') &&
    (value.networkName === null || typeof value.networkName === 'string')
}

export function loadEvents(): SavedEvents {
  const saved = localStorage.getItem(storageKey)
  if (saved === null) return { entries: [], showLive: true }
  const value: unknown = JSON.parse(saved)
  if (!isRecord(value) || !Array.isArray(value.entries) || value.entries.length > eventLimit ||
    !value.entries.every(isEvent) || typeof value.showLive !== 'boolean' ||
    new Set(value.entries.map((entry) => entry.id)).size !== value.entries.length) {
    throw new Error('Saved events have an invalid format.')
  }
  return { entries: value.entries, showLive: value.showLive }
}

export function saveEvents(value: SavedEvents) {
  localStorage.setItem(storageKey, JSON.stringify(value))
}

export function appendEvents(saved: SavedEvents, drafts: readonly EventDraft[]): SavedEvents {
  const timestamp = new Date().toISOString()
  const entries = drafts.map((draft) => ({
    ...draft,
    message: draft.message.replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, 1000),
    id: crypto.randomUUID(),
    timestamp,
  }))
  return { ...saved, entries: [...saved.entries, ...entries].slice(-eventLimit) }
}

export function scanEvents(previous: DiscoverySnapshot | null, updated: DiscoverySnapshot): EventDraft[] {
  const base = { source: 'activity', networkKey: updated.networkKey, networkName: updated.networkName ?? null } as const
  const oldDevices = new Map((previous?.networkKey === updated.networkKey ? previous.devices : []).map((device) => [device.id, device]))
  const events: EventDraft[] = [{
    ...base, level: 'info',
    message: `Scan completed: ${updated.devices.length} saved devices, ${updated.devices.filter((device) => device.status === 'Online').length} online.`,
  }]
  for (const device of updated.devices) {
    const old = oldDevices.get(device.id)
    const label = device.hostname ? `${device.hostname} (${device.ip})` : device.ip
    if (!old) events.push({ ...base, level: 'info', message: `Device first seen: ${label}.` })
    else if (old.status !== device.status) events.push({
      ...base, level: device.status === 'Not seen' ? 'warning' : 'info',
      message: `${label}: ${old.status === 'Not seen' ? 'Offline' : old.status} -> ${device.status === 'Not seen' ? 'Offline' : device.status} (between scans).`,
    })
  }

  for (const warning of [updated.nameLookupWarning, updated.networkNameWarning]) {
    if (warning) events.push({ ...base, level: 'warning', message: warning })
  }
  return events
}

export function deviceStatusEvents(previous: DiscoverySnapshot, updated: DiscoverySnapshot): EventDraft[] {
  const oldDevices = new Map(previous.devices.map((device) => [device.id, device]))
  const events: EventDraft[] = []
  for (const device of updated.devices) {
    const old = oldDevices.get(device.id)
    if (!old || old.status === device.status) continue
    const label = device.hostname ? `${device.hostname} (${device.ip})` : device.ip
    events.push({
      source: 'live', level: device.status === 'Online' ? 'info' : 'warning',
      networkKey: updated.networkKey, networkName: updated.networkName ?? null,
      message: `${label}: ${old.status === 'Not seen' ? 'Offline' : old.status} -> ${device.status === 'Not seen' ? 'Offline' : device.status} (device check).`,
    })
  }
  return events
}
