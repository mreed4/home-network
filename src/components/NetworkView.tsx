import { useNetworkContext } from '../contexts/NetworkContext'
import DevicesSection from './DevicesSection'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'

function NetworkView() {
  const { storageError, canRetryAssignments, retryAssignments, categoryError, canRetryCategories, retryCategories, nameError, canRetryNames, retryNames, selectedNetwork, discovery } = useNetworkContext()
  return (
    <>
      <NetworkIntro />
      <OverviewGrid />
      <NetworkMap key={selectedNetwork} />
      <PeopleSection />
      {storageError && (
        <div className="storage-notice" role="alert">
          {storageError} {canRetryAssignments && <button type="button" onClick={retryAssignments}>Retry saving assignments</button>}
        </div>
      )}
      {categoryError && (
        <div className="storage-notice" role="alert">
          {categoryError} {canRetryCategories && <button type="button" onClick={retryCategories}>Retry saving device types</button>}
        </div>
      )}
      {nameError && (
        <div className="storage-notice" role="alert">
          {nameError} {canRetryNames && <button type="button" onClick={retryNames}>Retry saving device names</button>}
        </div>
      )}
      <DevicesSection key={JSON.stringify([selectedNetwork, selectedNetwork === 'actual' ? discovery.snapshot?.networkKey : null])} />
    </>
  )
}

export default NetworkView
