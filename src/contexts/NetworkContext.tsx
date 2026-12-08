import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { Network } from 'lucide-react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import type { Device } from '../data/devices'
import type { Person } from '../data/people'
import useDeviceAssignments from '../hooks/useDeviceAssignments'
import useDiscovery from '../hooks/useDiscovery'
import usePeople from '../hooks/usePeople'

export type NetworkContextValue = {
  devices: readonly Device[]
  people: readonly Person[]
  peopleError: string | null
  canEditPeople: boolean
  addPerson: (name: string) => string | null
  assignments: DeviceAssignments
  canAssign: boolean
  storageError: string | null
  canRetryAssignments: boolean
  retryAssignments: () => void
  assignDevice: (deviceId: string, personId: string | null) => void
  discovery: ReturnType<typeof useDiscovery>
}

export const NetworkContext = createContext<NetworkContextValue | null>(null)

export function NetworkProvider({ children }: { children: ReactNode }) {
  const discovery = useDiscovery()
  const { people, peopleError, canEditPeople, addPerson } = usePeople()
  const { assignments, canAssign, storageError, assignDevice, canRetryAssignments, retryAssignments } = useDeviceAssignments(discovery.snapshot?.networkKey ?? null)
  const devices: Device[] = (discovery.snapshot?.devices ?? []).map((device) => ({
    id: device.id,
    name: device.hostname ?? device.ip,
    description: device.mac ? `MAC ${device.mac}` : 'Discovered device',
    category: 'Other',
    ip: device.ip,
    connection: 'Unknown',
    status: device.status,
    icon: Network,
  }))

  return (
    <NetworkContext.Provider value={{
      devices, people, peopleError, canEditPeople, addPerson, assignments,
      canAssign: canAssign && canEditPeople, storageError, assignDevice, canRetryAssignments, retryAssignments, discovery,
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
