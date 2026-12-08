import { useNetworkContext } from '../contexts/NetworkContext'
import DevicesSection from './DevicesSection'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'

function NetworkView() {
  const { storageError, canRetryAssignments, retryAssignments } = useNetworkContext()
  return (
    <>
      <NetworkIntro />
      <OverviewGrid />
      <NetworkMap />
      <PeopleSection />
      {storageError && (
        <div className="storage-notice" role="alert">
          {storageError} {canRetryAssignments && <button type="button" onClick={retryAssignments}>Retry saving assignments</button>}
        </div>
      )}
      <DevicesSection />
    </>
  )
}

export default NetworkView
