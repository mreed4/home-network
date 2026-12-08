import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { Network } from 'lucide-react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { devices } from '../data/devices'
import type { Device } from '../data/devices'
import { people } from '../data/people'
import type { Person } from '../data/people'
import useDeviceAssignments from '../hooks/useDeviceAssignments'
import useDiscovery from '../hooks/useDiscovery'

export type NetworkSelection = 'dummy' | 'actual'

export type NetworkContextValue = {
  selectedNetwork: NetworkSelection
  setSelectedNetwork: (network: NetworkSelection) => void
  devices: readonly Device[]
  people: readonly Person[]
  assignments: DeviceAssignments
  storageError: string | null
  assignDevice: (deviceId: string, personId: string | null) => void
  discovery: ReturnType<typeof useDiscovery>
}

export const NetworkContext = createContext<NetworkContextValue | null>(null)

const noPeople: readonly Person[] = []
const noAssignments: DeviceAssignments = {}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkSelection>('dummy')
  const { assignments, setAssignments, storageError } = useDeviceAssignments()
  const discovery = useDiscovery()
  const discoveredDevices: Device[] = (discovery.snapshot?.devices ?? []).map((device) => ({
    id: device.id,
    name: device.ip,
    description: device.mac ? `MAC ${device.mac}` : 'Discovered device',
    category: 'Other',
    ip: device.ip,
    connection: 'Unknown',
    status: device.status,
    personId: null,
    icon: Network,
  }))

  function assignDevice(deviceId: string, personId: string | null) {
    if (selectedNetwork !== 'dummy') throw new Error('Devices cannot be assigned on the actual network.')
    setAssignments((current) => ({ ...current, [deviceId]: personId }))
  }

  return (
    <NetworkContext.Provider value={{
      selectedNetwork,
      setSelectedNetwork,
      devices: selectedNetwork === 'dummy' ? devices : discoveredDevices,
      people: selectedNetwork === 'dummy' ? people : noPeople,
      assignments: selectedNetwork === 'dummy' ? assignments : noAssignments,
      storageError,
      assignDevice,
      discovery,
    }}>
      {children}
    </NetworkContext.Provider>
  )
}

export function useNetworkContext(): NetworkContextValue {
  const context = useContext(NetworkContext)
  if (!context) throw new Error('useNetworkContext must be used within a NetworkProvider.')
  return context
}
