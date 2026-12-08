import {
  Laptop, Lightbulb, Monitor, Smartphone, Speaker, Tablet, Tv,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Status = 'Online' | 'Offline' | 'Unknown' | 'Not seen'

export type Device = {
  id: string
  name: string
  description: string
  category: 'Computers' | 'Mobile' | 'Entertainment' | 'Smart home' | 'Other'
  ip: string
  connection: 'Wi-Fi' | 'Ethernet' | 'Unknown'
  status: Status
  personId: string | null
  icon: LucideIcon
}

export const devices: Device[] = [
  { id: 'living-room-tv', name: 'Living room TV', description: 'Smart TV', category: 'Entertainment', ip: '192.0.2.12', connection: 'Wi-Fi', status: 'Online', personId: 'household', icon: Tv },
  { id: 'macbook-pro', name: 'MacBook Pro', description: 'Laptop', category: 'Computers', ip: '192.0.2.24', connection: 'Wi-Fi', status: 'Online', personId: 'alex', icon: Laptop },
  { id: 'desktop-pc', name: 'Desktop PC', description: 'Desktop computer', category: 'Computers', ip: '192.0.2.31', connection: 'Ethernet', status: 'Online', personId: 'alex', icon: Monitor },
  { id: 'kitchen-speaker', name: 'Kitchen speaker', description: 'Smart speaker', category: 'Smart home', ip: '192.0.2.18', connection: 'Wi-Fi', status: 'Online', personId: 'household', icon: Speaker },
  { id: 'iphone', name: 'iPhone', description: 'Phone', category: 'Mobile', ip: '192.0.2.42', connection: 'Wi-Fi', status: 'Online', personId: 'sam', icon: Smartphone },
  { id: 'living-room-lights', name: 'Living room lights', description: 'Smart lighting', category: 'Smart home', ip: '192.0.2.53', connection: 'Wi-Fi', status: 'Online', personId: 'household', icon: Lightbulb },
  { id: 'ipad', name: 'iPad', description: 'Tablet', category: 'Mobile', ip: '192.0.2.39', connection: 'Wi-Fi', status: 'Offline', personId: 'sam', icon: Tablet },
  { id: 'bedroom-speaker', name: 'Bedroom speaker', description: 'Smart speaker', category: 'Smart home', ip: '192.0.2.61', connection: 'Wi-Fi', status: 'Offline', personId: 'household', icon: Speaker },
]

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
