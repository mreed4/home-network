import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { devices } from '../data/devices'
import type { Device } from '../data/devices'
import { people } from '../data/people'
import type { Person } from '../data/people'
import useDeviceAssignments from '../hooks/useDeviceAssignments'

export type NetworkSelection = 'dummy' | 'actual'

export type NetworkContextValue = {
  selectedNetwork: NetworkSelection
  setSelectedNetwork: (network: NetworkSelection) => void
  devices: readonly Device[]
  people: readonly Person[]
  assignments: DeviceAssignments
  storageError: string | null
  assignDevice: (deviceId: string, personId: string | null) => void
}

export const NetworkContext = createContext<NetworkContextValue | null>(null)

const noDevices: readonly Device[] = []
const noPeople: readonly Person[] = []
const noAssignments: DeviceAssignments = {}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkSelection>('dummy')
  const { assignments, setAssignments, storageError } = useDeviceAssignments()

  function assignDevice(deviceId: string, personId: string | null) {
    if (selectedNetwork !== 'dummy') throw new Error('Devices cannot be assigned on the actual network.')
    setAssignments((current) => ({ ...current, [deviceId]: personId }))
  }

  return (
    <NetworkContext.Provider value={{
      selectedNetwork,
      setSelectedNetwork,
      devices: selectedNetwork === 'dummy' ? devices : noDevices,
      people: selectedNetwork === 'dummy' ? people : noPeople,
      assignments: selectedNetwork === 'dummy' ? assignments : noAssignments,
      storageError,
      assignDevice,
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
