import { useNetworkContext } from '../contexts/NetworkContext'
import DevicesSection from './DevicesSection'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'

function NetworkView() {
  const { selectedNetwork, storageError } = useNetworkContext()
  return (
    <>
      <NetworkIntro />
      <OverviewGrid />
      <NetworkMap />
      <PeopleSection />
      {selectedNetwork === 'dummy' && storageError && <p className="storage-notice" role="alert">{storageError}</p>}
      <DevicesSection key={selectedNetwork} />
    </>
  )
}

export default NetworkView
