import type { DiscoverySnapshot } from './discoveredDevices'

export type NetworkIdentity = {
  networkKey: string
  networkName: string | null
  networkNameWarning: string | null
}

export type SavedNetwork = {
  id: string
  routeKey: string
  name: string | null
  storageKey: string
}

const storageKey = 'homefield-known-networks'

export function networkId(networkKey: string, networkName: string | null): string {
  return JSON.stringify([networkKey, networkName])
}

export function parseNetworkIdentity(value: unknown): NetworkIdentity {
  if (typeof value !== 'object' || value === null ||
    !('networkKey' in value) || typeof value.networkKey !== 'string' || value.networkKey.length === 0 || value.networkKey.length > 512 ||
    !('networkName' in value) || !(value.networkName === null || typeof value.networkName === 'string' && value.networkName.trim().length > 0 && value.networkName.length <= 128 && !/[\x00-\x1f\x7f]/.test(value.networkName)) ||
    !('networkNameWarning' in value) || !(value.networkNameWarning === null || typeof value.networkNameWarning === 'string' && value.networkNameWarning.length <= 2000)) {
    throw new Error('The local service returned an invalid network identity.')
  }
  return { networkKey: value.networkKey, networkName: value.networkName, networkNameWarning: value.networkNameWarning }
}

export function loadKnownNetworks(snapshots: DiscoverySnapshot[]): SavedNetwork[] {
  const saved = localStorage.getItem(storageKey)
  const value: unknown = saved === null ? [] : JSON.parse(saved)
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'object' || entry === null ||
    typeof entry.routeKey !== 'string' || !entry.routeKey || typeof entry.storageKey !== 'string' || !entry.storageKey ||
    !(entry.name === null || typeof entry.name === 'string' && entry.name.trim().length > 0) ||
    entry.id !== networkId(entry.routeKey, entry.name))) {
    throw new Error('Saved network list has an invalid format.')
  }
  const entries: SavedNetwork[] = value
  if (new Set(entries.map((entry) => entry.id)).size !== entries.length ||
    new Set(entries.map((entry) => entry.storageKey)).size !== entries.length) {
    throw new Error('Saved network list contains duplicate entries.')
  }
  for (const snapshot of snapshots) {
    if (entries.some((entry) => entry.storageKey === snapshot.networkKey)) continue
    const name = snapshot.networkName ?? null
    const id = networkId(snapshot.networkKey, name)
    if (!entries.some((entry) => entry.id === id)) {
      entries.push({ id, routeKey: snapshot.networkKey, name, storageKey: snapshot.networkKey })
    }
  }
  return entries
}

export function rememberNetwork(entries: SavedNetwork[], identity: NetworkIdentity): SavedNetwork[] {
  const id = networkId(identity.networkKey, identity.networkName)
  if (entries.some((entry) => entry.id === id)) return entries
  let key = identity.networkKey
  if (entries.some((entry) => entry.storageKey === key)) {
    key = `network:${id}`
    let suffix = 2
    while (entries.some((entry) => entry.storageKey === key)) key = `network:${id}:${suffix++}`
  }
  return [...entries, { id, routeKey: identity.networkKey, name: identity.networkName, storageKey: key }]
}

export function saveKnownNetworks(entries: SavedNetwork[]): void {
  localStorage.setItem(storageKey, JSON.stringify(entries))
}
