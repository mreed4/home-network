export const dashboardTabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'map', label: 'Map' },
  { id: 'speed', label: 'Speed' },
  { id: 'devices', label: 'Devices' },
  { id: 'people', label: 'People' },
  { id: 'events', label: 'Events' },
] as const

export type DashboardTab = typeof dashboardTabs[number]['id']

export type DashboardNavigation = {
  tab: DashboardTab
  direction: 'forward' | 'backward'
}

export function updateDashboardNavigation(current: DashboardNavigation, tab: DashboardTab): DashboardNavigation {
  if (current.tab === tab) return current
  const previousIndex = dashboardTabs.findIndex((item) => item.id === current.tab)
  const nextIndex = dashboardTabs.findIndex((item) => item.id === tab)
  return { tab, direction: nextIndex > previousIndex ? 'forward' : 'backward' }
}

export function readDashboardTab(): DashboardTab {
  const hash = typeof window === 'undefined' ? '' : window.location.hash
  return dashboardTabs.find((tab) => `#${tab.id}` === hash)?.id ?? 'overview'
}
