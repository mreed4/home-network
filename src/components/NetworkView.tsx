import { Router } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'
import DevicesSection from './DevicesSection'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'

function NetworkView() {
  const { selectedNetwork, storageError } = useNetworkContext()
  if (selectedNetwork === 'actual') {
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
      <OverviewGrid />
      <NetworkMap />
      <PeopleSection />
      {storageError && <p className="storage-notice" role="alert">{storageError}</p>}
      <DevicesSection />
    </>
  )
}

export default NetworkView
