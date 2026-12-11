export const dashboardTabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'devices', label: 'Devices' },
  { id: 'people', label: 'People' },
] as const

export type DashboardTab = typeof dashboardTabs[number]['id']

export function readDashboardTab(): DashboardTab {
  const hash = typeof window === 'undefined' ? '' : window.location.hash
  return dashboardTabs.find((tab) => `#${tab.id}` === hash)?.id ?? 'overview'
}
