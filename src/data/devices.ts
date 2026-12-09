import { Laptop, Lightbulb, Network, Smartphone, Tv } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Status = 'Online' | 'Unknown' | 'Not seen'

export function isRouter(ip: string): boolean {
  return ip === '192.168.12.1'
}

export const statusLabels: Record<Status, string> = {
  Online: 'Online',
  Unknown: 'Unknown',
  'Not seen': 'Offline',
}

export const deviceGroups = [
  { name: 'Computers', icon: Laptop, className: 'sage' },
  { name: 'Mobile', icon: Smartphone, className: 'blue' },
  { name: 'Entertainment', icon: Tv, className: 'peach' },
  { name: 'Smart home', icon: Lightbulb, className: 'lavender' },
  { name: 'Other', icon: Network, className: 'blue' },
] as const

export type DeviceCategory = typeof deviceGroups[number]['name']

export function isDeviceCategory(value: unknown): value is DeviceCategory {
  return deviceGroups.some((group) => group.name === value)
}

export type Device = {
  id: string
  name: string
  originalName?: string
  description: string
  category: DeviceCategory
  ip: string
  mac?: string | null
  status: Status
  icon: LucideIcon
  isNew: boolean
}
