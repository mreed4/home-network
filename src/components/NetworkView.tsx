import { useEffect, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { dashboardTabs, readDashboardTab } from '../data/dashboardTabs'
import Breadcrumb from './Breadcrumb'
import DevicesSection from './DevicesSection'
import RouterVisibilityToggle from './RouterVisibilityToggle'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'
import ResponsiveControls from './ResponsiveControls'

function NetworkView({ navigationActions }: { navigationActions?: ReactNode }) {
  const [activeTab, setActiveTab] = useState(readDashboardTab)
  const { storageError, canRetryAssignments, retryAssignments, categoryError, canRetryCategories, retryCategories, nameError, canRetryNames, retryNames, selectedNetwork, discovery } = useNetworkContext()

  useEffect(() => {
    const updateTab = () => setActiveTab(readDashboardTab())
    window.addEventListener('hashchange', updateTab)
    updateTab()
    return () => window.removeEventListener('hashchange', updateTab)
  }, [])

  function navigateTabs(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    let nextIndex: number
    switch (event.key) {
      case 'ArrowRight': nextIndex = (index + 1) % dashboardTabs.length; break
      case 'ArrowLeft': nextIndex = (index + dashboardTabs.length - 1) % dashboardTabs.length; break
      case 'Home': nextIndex = 0; break
      case 'End': nextIndex = dashboardTabs.length - 1; break
      default: return
    }
    event.preventDefault()
    const nextTab = document.getElementById(`tab-${dashboardTabs[nextIndex].id}`)
    nextTab?.focus()
    nextTab?.click()
  }

  return (
    <>
      <div className="dashboard-navigation">
        <Breadcrumb currentPage={dashboardTabs.find((tab) => tab.id === activeTab)?.label ?? 'Overview'} />
        <ResponsiveControls>
          <RouterVisibilityToggle />
          {navigationActions}
        </ResponsiveControls>
      </div>
      <NetworkIntro key={selectedNetwork} />
      <div className="dashboard-tabs" role="tablist" aria-label="Network dashboard">
        {dashboardTabs.map((tab, index) => (
          <a
            key={tab.id}
            id={`tab-${tab.id}`}
            href={`#${tab.id}`}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onKeyDown={(event) => navigateTabs(event, index)}
          >{tab.label}</a>
        ))}
      </div>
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
      <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" tabIndex={0} hidden={activeTab !== 'overview'}>
        <OverviewGrid />
        <NetworkMap key={selectedNetwork} />
      </div>
      <div id="panel-devices" role="tabpanel" aria-labelledby="tab-devices" tabIndex={0} hidden={activeTab !== 'devices'}>
        <DevicesSection key={JSON.stringify([selectedNetwork, selectedNetwork === 'actual' ? discovery.snapshot?.networkKey : null])} />
      </div>
      <div id="panel-people" role="tabpanel" aria-labelledby="tab-people" tabIndex={0} hidden={activeTab !== 'people'}>
        <PeopleSection />
      </div>
    </>
  )
}

export default NetworkView
