import { loadDeviceCategories, saveDeviceCategories } from '../data/deviceAssignments'
import useDeviceSettings from './useDeviceSettings'

const storage = { label: 'device types', load: loadDeviceCategories, save: saveDeviceCategories }

function useDeviceCategories(networkKey: string | null) {
  const settings = useDeviceSettings(networkKey, storage)
  return {
    categories: settings.values,
    canSetCategory: settings.ready,
    categoryError: settings.storageError,
    canRetryCategories: settings.canRetry,
    retryCategories: settings.retry,
    setDeviceCategory: settings.setDeviceValue,
  }
}

export default useDeviceCategories
