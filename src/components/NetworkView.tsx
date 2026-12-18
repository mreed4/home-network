import { useEffect, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'
import { dashboardTabs, readDashboardTab, updateDashboardNavigation } from '../data/dashboardTabs'
import type { DashboardNavigation } from '../data/dashboardTabs'
import Breadcrumb from './Breadcrumb'
import AddPersonForm from './AddPersonForm'
import DevicesSection from './DevicesSection'
import RouterVisibilityToggle from './RouterVisibilityToggle'
import NetworkIntro from './NetworkIntro'
import NetworkMap from './NetworkMap'
import OverviewGrid from './OverviewGrid'
import PeopleSection from './PeopleSection'
import ResponsiveControls from './ResponsiveControls'
import EventsSection from './EventsSection'
import SpeedSection from './SpeedSection'
import useSpeedHistory from '../hooks/useSpeedHistory'
import useInternetStatus from '../hooks/useInternetStatus'
import useDemoInternet from '../hooks/useDemoInternet'
import useInternetProvider from '../hooks/useInternetProvider'
import useAddPersonForm from '../hooks/useAddPersonForm'
import useSlidingIndicator from '../hooks/useSlidingIndicator'

function NetworkView({ navigationActions }: { navigationActions?: ReactNode }) {
  const [navigation, setNavigation] = useState<DashboardNavigation>(() => ({ tab: readDashboardTab(), direction: 'forward' }))
  const { tab: activeTab, direction } = navigation
  const [overviewView, setOverviewView] = useState<'map' | 'speed'>('map')
  const [testNotices, setTestNotices] = useState<{ nextId: number; ids: number[] }>({ nextId: 1, ids: [] })
  const tabsRef = useSlidingIndicator(activeTab)
  const overviewSelectorRef = useSlidingIndicator(overviewView)
  const { storageError, canRetryAssignments, retryAssignments, categoryError, canRetryCategories, retryCategories, nameError, canRetryNames, retryNames, selectedNetwork, discovery, eventLog, isViewingCurrent, viewedNetwork } = useNetworkContext()
  const currentActual = selectedNetwork === 'actual' && isViewingCurrent
  const speedHistory = useSpeedHistory(currentActual, viewedNetwork?.storageKey ?? null, viewedNetwork?.id)
  const internetProvider = useInternetProvider()
  const checkedInternet = useInternetStatus(currentActual, eventLog.addEvents)
  const internetStatus = selectedNetwork === 'actual' && viewedNetwork && !isViewingCurrent
    ? { ...checkedInternet, state: 'unknown' as const, error: null, networkConnected: true }
    : checkedInternet
  const demoInternet = useDemoInternet()
  const addPersonForm = useAddPersonForm()

  useEffect(() => {
    const updateTab = () => {
      const tab = readDashboardTab()
      setNavigation((current) => updateDashboardNavigation(current, tab))
    }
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
          <button type="button" className="router-toggle" onClick={() => setTestNotices(({ nextId, ids }) => ({ nextId: nextId + 1, ids: [...ids, nextId] }))}>
            Add test notice
          </button>
        </ResponsiveControls>
      </div>
      <NetworkIntro
        key={`${selectedNetwork}:${viewedNetwork?.id ?? ''}`}
        internetStatus={internetStatus}
        demoInternetConnected={demoInternet.connected}
        showScanControls={activeTab === 'overview' || activeTab === 'devices'}
        speedTest={speedHistory}
        showSpeedAction={activeTab === 'speed' && currentActual}
        testNotices={testNotices.ids}
        dismissTestNotice={(id) => setTestNotices((current) => ({ ...current, ids: current.ids.filter((noticeId) => noticeId !== id) }))}
        internetError={internetStatus.networkConnected ? internetStatus.error : null}
        peopleAction={<div className="intro-people-action" hidden={activeTab !== 'people'}><AddPersonForm state={addPersonForm} className="intro-person-form" /></div>}
      />
      <label className="dashboard-page-menu">
        <span>Page</span>
        <select aria-label="Dashboard page" value={activeTab} onChange={(event) => { window.location.hash = `#${event.currentTarget.value}` }}>
          {dashboardTabs.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
        </select>
      </label>
      <div ref={tabsRef} className="dashboard-tabs" role="tablist" aria-label="Network dashboard">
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
      {selectedNetwork === 'actual' && eventLog.error && <p className="storage-notice" role="alert">{eventLog.error}</p>}
      <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'overview'}>
        <OverviewGrid />
        <div className="overview-feature">
          <div ref={overviewSelectorRef} className="overview-view-selector" role="group" aria-label="Overview view">
            <button type="button" aria-pressed={overviewView === 'map'} aria-controls="overview-map-view" onClick={() => setOverviewView('map')}>Map</button>
            <button type="button" aria-pressed={overviewView === 'speed'} aria-controls="overview-speed-view" onClick={() => setOverviewView('speed')}>Speed</button>
          </div>
          <div id="overview-map-view" hidden={overviewView !== 'map'}>
            <NetworkMap idPrefix="overview-" internetStatus={internetStatus} demoInternet={demoInternet} />
          </div>
          <div id="overview-speed-view" hidden={overviewView !== 'speed'}>
            <SpeedSection idPrefix="overview-" history={speedHistory} internetProvider={internetProvider} showManualTest={currentActual} />
          </div>
        </div>
        <DevicesSection idPrefix="overview-list-" key={`overview-${JSON.stringify([selectedNetwork, selectedNetwork === 'actual' ? discovery.snapshot?.networkKey : null])}`} />
        <PeopleSection idPrefix="overview-" />
        <EventsSection idPrefix="overview-" />
      </div>
      <div id="panel-map" role="tabpanel" aria-labelledby="tab-map" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'map'}>
        <NetworkMap internetStatus={internetStatus} demoInternet={demoInternet} />
      </div>
      <div id="panel-speed" role="tabpanel" aria-labelledby="tab-speed" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'speed'}>
        <SpeedSection history={speedHistory} internetProvider={internetProvider} />
      </div>
      <div id="panel-devices" role="tabpanel" aria-labelledby="tab-devices" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'devices'}>
        <OverviewGrid titleId="devices-summary-title" />
        <DevicesSection key={JSON.stringify([selectedNetwork, selectedNetwork === 'actual' ? discovery.snapshot?.networkKey : null])} />
      </div>
      <div id="panel-people" role="tabpanel" aria-labelledby="tab-people" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'people'}>
        <PeopleSection showAddPersonForm={false} />
      </div>
      <div id="panel-events" role="tabpanel" aria-labelledby="tab-events" tabIndex={0} data-page-direction={direction} hidden={activeTab !== 'events'}>
        <EventsSection />
      </div>
    </>
  )
}

export default NetworkView
