import { Laptop, Lightbulb, Smartphone, Tv } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Status = 'Online' | 'Unknown' | 'Not seen'

export type Device = {
  id: string
  name: string
  description: string
  category: 'Computers' | 'Mobile' | 'Entertainment' | 'Smart home' | 'Other'
  ip: string
  connection: 'Wi-Fi' | 'Ethernet' | 'Unknown'
  status: Status
  icon: LucideIcon
}

export const deviceGroups: {
  name: Device['category']
  icon: LucideIcon
  className: string
}[] = [
  { name: 'Computers', icon: Laptop, className: 'sage' },
  { name: 'Mobile', icon: Smartphone, className: 'blue' },
  { name: 'Entertainment', icon: Tv, className: 'peach' },
  { name: 'Smart home', icon: Lightbulb, className: 'lavender' },
]
