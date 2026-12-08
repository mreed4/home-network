import { loadDeviceAssignments, saveDeviceAssignments } from '../data/deviceAssignments'
import useDeviceSettings from './useDeviceSettings'

const storage = { label: 'assignments', load: loadDeviceAssignments, save: saveDeviceAssignments }

function useDeviceAssignments(networkKey: string | null) {
  const settings = useDeviceSettings(networkKey, storage)
  return {
    assignments: settings.values,
    canAssign: settings.ready,
    storageError: settings.storageError,
    canRetryAssignments: settings.canRetry,
    retryAssignments: settings.retry,
    assignDevice: settings.setDeviceValue,
  }
}

export default useDeviceAssignments
