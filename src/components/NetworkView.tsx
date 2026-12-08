import { Router } from 'lucide-react'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { devices } from '../data/devices'
import DevicesSection from './DevicesSection'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import type { NetworkSelection } from './NetworkSelector'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'

type NetworkViewProps = {
  network: NetworkSelection
  assignments: DeviceAssignments
  storageError: string | null
  onAssignmentChange: (deviceId: string, personId: string | null) => void
}

function NetworkView({ network, assignments, storageError, onAssignmentChange }: NetworkViewProps) {
  if (network === 'actual') {
    return (
      <section className="actual-network-empty" aria-labelledby="actual-network-title">
        <span className="actual-network-icon"><Router size={24} aria-hidden="true" /></span>
        <div className="eyebrow">YOUR NETWORK</div>
        <h1 id="actual-network-title">Actual network</h1>
        <p>No network is connected. This view is empty until a network integration is added.</p>
      </section>
    )
  }

  return (
    <>
      <NetworkIntro />
      <OverviewGrid devices={devices} />
      <NetworkMap devices={devices} />
      <PeopleSection devices={devices} assignments={assignments} />
      {storageError && <p className="storage-notice" role="alert">{storageError}</p>}
      <DevicesSection devices={devices} assignments={assignments} onAssignmentChange={onAssignmentChange} />
    </>
  )
}

export default NetworkView
