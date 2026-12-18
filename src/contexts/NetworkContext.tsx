import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { Network } from 'lucide-react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { loadDummyAssignments, saveDummyAssignments, loadDummyCategories, saveDummyCategories, loadDeviceNames, saveDeviceNames, loadDummyNames, saveDummyNames } from '../data/deviceAssignments'
import { deviceGroups, isRouter } from '../data/devices'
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
import useRouterVisibility from '../hooks/useRouterVisibility'
import useEventLog from '../hooks/useEventLog'
import useKnownNetworks from '../hooks/useKnownNetworks'
import type { SavedNetwork } from '../data/networks'

export type NetworkContextValue = {
  devices: readonly Device[]
  selectedNetwork: NetworkSelection
  setSelectedNetwork: (network: NetworkSelection) => void
  selectionError: string | null
  knownNetworks: readonly SavedNetwork[]
  currentNetwork: SavedNetwork | null
  viewedNetwork: SavedNetwork | null
  isViewingCurrent: boolean
  networkDetectionError: string | null
  selectKnownNetwork: (id: string) => void
  showRouter: boolean
  routerVisibilityError: string | null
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
  canRenameDevice: boolean
  renameDevice: (deviceId: string, name: string | null) => void
  nameError: string | null
  canRetryNames: boolean
  retryNames: () => void
  discovery: ReturnType<typeof useDiscovery>
  eventLog: ReturnType<typeof useEventLog>
}

export const NetworkContext = createContext<NetworkContextValue | null>(null)

const dummyAssignmentStorage = { label: 'demo assignments', load: loadDummyAssignments, save: saveDummyAssignments }
const dummyCategoryStorage = { label: 'demo device types', load: loadDummyCategories, save: saveDummyCategories }
const deviceNameStorage = { label: 'device names', load: loadDeviceNames, save: saveDeviceNames }
const dummyNameStorage = { label: 'demo device names', load: loadDummyNames, save: saveDummyNames }

export function NetworkProvider({ children }: { children: ReactNode }) {
  const { showRouter, routerVisibilityError, toggleRouter } = useRouterVisibility()
  const { selectedNetwork, setSelectedNetwork, selectionError } = useNetworkSelection()
  const eventLog = useEventLog()
  const known = useKnownNetworks(() => setSelectedNetwork('actual'))
  const isViewingCurrent = !!known.current && known.current.id === known.selected?.id
  const discovery = useDiscovery(eventLog.addEvents, selectedNetwork === 'actual' && isViewingCurrent, {
    network: known.selected, isCurrent: isViewingCurrent,
  })
  const actualPeople = usePeople()
  const samplePeople = usePeople('homefield-dummy-people', dummyPeople)
  const actualAssignments = useDeviceAssignments(discovery.snapshot?.networkKey ?? null)
  const actualCategories = useDeviceCategories(discovery.snapshot?.networkKey ?? null)
  const sampleAssignments = useDeviceSettings('dummy', dummyAssignmentStorage)
  const sampleCategories = useDeviceSettings('dummy', dummyCategoryStorage)
  const actualNames = useDeviceSettings(discovery.snapshot?.networkKey ?? null, deviceNameStorage)
  const sampleNames = useDeviceSettings('dummy', dummyNameStorage)
  const isDummy = selectedNetwork === 'dummy'
  const { people, peopleError, canEditPeople, addPerson } = isDummy ? samplePeople : actualPeople
  const assignments = isDummy ? { ...dummyAssignments, ...sampleAssignments.values } : actualAssignments.assignments
  const categories = isDummy ? sampleCategories.values : actualCategories.categories
  const names = isDummy ? sampleNames.values : actualNames.values
  const sourceDevices: Device[] = isDummy ? dummyDevices : (discovery.snapshot?.devices ?? []).map((device) => ({
    id: device.id,
    name: device.hostname ?? device.ip,
    description: '',
    category: 'Other',
    ip: device.ip,
    mac: device.mac,
    status: device.status,
    icon: Network,
    isNew: device.isNew,
  }))
  const devices = sourceDevices.filter((device) => isDummy || showRouter || !isRouter(device.ip)).map((device) => {
    const category = categories[device.id] ?? device.category
    const group = deviceGroups.find((item) => item.name === category)
    if (!group) throw new Error(`Unknown device type: ${category}`)
    return { ...device, originalName: device.name, name: names[device.id] ?? device.name, category, icon: category === device.category ? device.icon : group.icon }
  })
  const storageError = [actualAssignments.storageError, sampleAssignments.storageError].filter(Boolean).join(' ') || null
  const categoryError = [actualCategories.categoryError, sampleCategories.storageError].filter(Boolean).join(' ') || null
  const nameError = [actualNames.storageError, sampleNames.storageError].filter(Boolean).join(' ') || null

  return (
    <NetworkContext.Provider value={{
      devices, selectedNetwork, setSelectedNetwork, selectionError,
      knownNetworks: known.networks, currentNetwork: known.current, viewedNetwork: known.selected,
      isViewingCurrent, networkDetectionError: known.error,
      selectKnownNetwork: (id) => { known.selectNetwork(id); setSelectedNetwork('actual') },
      showRouter, routerVisibilityError, toggleRouter,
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
      canRenameDevice: isDummy ? sampleNames.ready : actualNames.ready,
      renameDevice: isDummy ? sampleNames.setDeviceValue : actualNames.setDeviceValue,
      nameError,
      canRetryNames: actualNames.canRetry || sampleNames.canRetry,
      retryNames: () => { actualNames.retry(); sampleNames.retry() },
      discovery,
      eventLog,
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
