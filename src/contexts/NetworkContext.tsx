import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { deviceGroups, isLikelyRouter } from '../data/devices'
import type { Device, DeviceCategory } from '../data/devices'
import type { Person } from '../data/people'
import useDeviceAssignments from '../hooks/useDeviceAssignments'
import useDeviceCategories from '../hooks/useDeviceCategories'
import useDiscovery from '../hooks/useDiscovery'
import usePeople from '../hooks/usePeople'

export type NetworkContextValue = {
  devices: readonly Device[]
  showRouter: boolean
  toggleRouter: () => void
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
  canSetCategory: boolean
  setDeviceCategory: (deviceId: string, category: DeviceCategory) => void
  categoryError: string | null
  canRetryCategories: boolean
  retryCategories: () => void
  discovery: ReturnType<typeof useDiscovery>
}

export const NetworkContext = createContext<NetworkContextValue | null>(null)

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [showRouter, setShowRouter] = useState(true)
  const discovery = useDiscovery()
  const { people, peopleError, canEditPeople, addPerson } = usePeople()
  const { assignments, canAssign, storageError, assignDevice, canRetryAssignments, retryAssignments } = useDeviceAssignments(discovery.snapshot?.networkKey ?? null)
  const { categories, canSetCategory, setDeviceCategory, categoryError, canRetryCategories, retryCategories } = useDeviceCategories(discovery.snapshot?.networkKey ?? null)
  const devices: Device[] = (discovery.snapshot?.devices ?? []).filter((device) => showRouter || !isLikelyRouter(device.ip)).map((device) => {
    const category = categories[device.id] ?? 'Other'
    const group = deviceGroups.find((item) => item.name === category)
    if (!group) throw new Error(`Unknown device type: ${category}`)
    return {
      id: device.id,
      name: device.hostname ?? device.ip,
      description: device.mac ? `MAC ${device.mac}` : 'Discovered device',
      category,
      ip: device.ip,
      status: device.status,
      icon: group.icon,
      isNew: device.isNew,
    }
  })

  return (
    <NetworkContext.Provider value={{
      devices, showRouter, toggleRouter: () => setShowRouter((current) => !current),
      people, peopleError, canEditPeople, addPerson, assignments,
      canAssign: canAssign && canEditPeople, storageError, assignDevice, canRetryAssignments, retryAssignments,
      canSetCategory, setDeviceCategory, categoryError, canRetryCategories, retryCategories, discovery,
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
