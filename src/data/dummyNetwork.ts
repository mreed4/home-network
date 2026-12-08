import { Laptop, Lightbulb, Monitor, Smartphone, Speaker, Tablet, Tv } from 'lucide-react'
import type { Device } from './devices'
import type { DeviceAssignments } from './deviceAssignments'
import { household } from './people'

export const dummyPeople = [household, { id: 'alex', name: 'Alex' }, { id: 'sam', name: 'Sam' }]

export const dummyDevices: Device[] = [
  { id: 'living-room-tv', name: 'Living room TV', description: 'Smart TV', category: 'Entertainment', ip: '192.0.2.12', status: 'Online', icon: Tv, isNew: false },
  { id: 'macbook-pro', name: 'MacBook Pro', description: 'Laptop', category: 'Computers', ip: '192.0.2.24', status: 'Online', icon: Laptop, isNew: false },
  { id: 'desktop-pc', name: 'Desktop PC', description: 'Desktop computer', category: 'Computers', ip: '192.0.2.31', status: 'Online', icon: Monitor, isNew: false },
  { id: 'kitchen-speaker', name: 'Kitchen speaker', description: 'Smart speaker', category: 'Smart home', ip: '192.0.2.18', status: 'Online', icon: Speaker, isNew: true },
  { id: 'iphone', name: 'iPhone', description: 'Phone', category: 'Mobile', ip: '192.0.2.42', status: 'Online', icon: Smartphone, isNew: false },
  { id: 'living-room-lights', name: 'Living room lights', description: 'Smart lighting', category: 'Smart home', ip: '192.0.2.53', status: 'Online', icon: Lightbulb, isNew: false },
  { id: 'ipad', name: 'iPad', description: 'Tablet', category: 'Mobile', ip: '192.0.2.39', status: 'Not seen', icon: Tablet, isNew: false },
  { id: 'bedroom-speaker', name: 'Bedroom speaker', description: 'Smart speaker', category: 'Smart home', ip: '192.0.2.61', status: 'Not seen', icon: Speaker, isNew: false },
]

export const dummyAssignments: DeviceAssignments = {
  'living-room-tv': 'household',
  'macbook-pro': 'alex',
  'desktop-pc': 'alex',
  'kitchen-speaker': 'household',
  iphone: 'sam',
  'living-room-lights': 'household',
  ipad: 'sam',
  'bedroom-speaker': 'household',
}
