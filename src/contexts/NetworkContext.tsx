import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { Network } from 'lucide-react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { loadDummyAssignments, saveDummyAssignments, loadDummyCategories, saveDummyCategories } from '../data/deviceAssignments'
import { deviceGroups, isLikelyRouter } from '../data/devices'
import { dummyAssignments, dummyDevices, dummyPeople } from '../data/dummyNetwork'
import type { Device, DeviceCategory } from '../data/devices'
import type { Person } from '../data/people'
import useDeviceAssignments from '../hooks/useDeviceAssignments'
import useDeviceCategories from '../hooks/useDeviceCategories'
import useDiscovery from '../hooks/useDiscovery'
import useDeviceSettings from '../hooks/useDeviceSettings'
import useNetworkSelection from '../hooks/useNetworkSelection'
import type { NetworkSelection } from '../hooks/useNetworkSelection'
import usePeople from '../hooks/usePeople'

export type NetworkContextValue = {
  devices: readonly Device[]
  selectedNetwork: NetworkSelection
  setSelectedNetwork: (network: NetworkSelection) => void
  selectionError: string | null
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

const dummyAssignmentStorage = { label: 'demo assignments', load: loadDummyAssignments, save: saveDummyAssignments }
const dummyCategoryStorage = { label: 'demo device types', load: loadDummyCategories, save: saveDummyCategories }

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [showRouter, setShowRouter] = useState(true)
  const { selectedNetwork, setSelectedNetwork, selectionError } = useNetworkSelection()
  const discovery = useDiscovery()
  const actualPeople = usePeople()
  const samplePeople = usePeople('homefield-dummy-people', dummyPeople)
  const actualAssignments = useDeviceAssignments(discovery.snapshot?.networkKey ?? null)
  const actualCategories = useDeviceCategories(discovery.snapshot?.networkKey ?? null)
  const sampleAssignments = useDeviceSettings('dummy', dummyAssignmentStorage)
  const sampleCategories = useDeviceSettings('dummy', dummyCategoryStorage)
  const isDummy = selectedNetwork === 'dummy'
  const { people, peopleError, canEditPeople, addPerson } = isDummy ? samplePeople : actualPeople
  const assignments = isDummy ? { ...dummyAssignments, ...sampleAssignments.values } : actualAssignments.assignments
  const categories = isDummy ? sampleCategories.values : actualCategories.categories
  const sourceDevices: Device[] = isDummy ? dummyDevices : (discovery.snapshot?.devices ?? []).map((device) => ({
    id: device.id,
    name: device.hostname ?? device.ip,
    description: device.mac ? `MAC ${device.mac}` : 'Discovered device',
    category: 'Other',
    ip: device.ip,
    status: device.status,
    icon: Network,
    isNew: device.isNew,
  }))
  const devices = sourceDevices.filter((device) => isDummy || showRouter || !isLikelyRouter(device.ip)).map((device) => {
    const category = categories[device.id] ?? device.category
    const group = deviceGroups.find((item) => item.name === category)
    if (!group) throw new Error(`Unknown device type: ${category}`)
    return { ...device, category, icon: category === device.category ? device.icon : group.icon }
  })
  const storageError = [actualAssignments.storageError, sampleAssignments.storageError].filter(Boolean).join(' ') || null
  const categoryError = [actualCategories.categoryError, sampleCategories.storageError].filter(Boolean).join(' ') || null

  return (
    <NetworkContext.Provider value={{
      devices, selectedNetwork, setSelectedNetwork, selectionError,
      showRouter, toggleRouter: () => setShowRouter((current) => !current),
      people, peopleError, canEditPeople, addPerson, assignments,
      canAssign: (isDummy ? sampleAssignments.ready : actualAssignments.canAssign) && canEditPeople,
      storageError,
      assignDevice: isDummy ? sampleAssignments.setDeviceValue : actualAssignments.assignDevice,
      canRetryAssignments: actualAssignments.canRetryAssignments || sampleAssignments.canRetry,
      retryAssignments: () => { actualAssignments.retryAssignments(); sampleAssignments.retry() },
      canSetCategory: isDummy ? sampleCategories.ready : actualCategories.canSetCategory,
      setDeviceCategory: isDummy ? sampleCategories.setDeviceValue : actualCategories.setDeviceCategory,
      categoryError,
      canRetryCategories: actualCategories.canRetryCategories || sampleCategories.canRetry,
      retryCategories: () => { actualCategories.retryCategories(); sampleCategories.retry() },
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
