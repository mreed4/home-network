import AppHeader from './components/AppHeader'
import Breadcrumb from './components/Breadcrumb'
import DevicesSection from './components/DevicesSection'
import NetworkIntro from './components/NetworkIntro'
import NetworkMap from './components/NetworkMap'
import OverviewGrid from './components/OverviewGrid'
import PageFooter from './components/PageFooter'
import { devices } from './data/devices'
import PeopleSection from './components/PeopleSection'
import useDeviceAssignments from './hooks/useDeviceAssignments'
import useTheme from './hooks/useTheme'

function App() {
  const { isDarkMode, themeError, toggleTheme } = useTheme()
  const { assignments, setAssignments, storageError } = useDeviceAssignments()

  return (
    <div className={`app-shell${isDarkMode ? ' theme-dark' : ''}`}>
      <AppHeader
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleTheme}
      />
      <main className="main">
        <Breadcrumb />
        <NetworkIntro />
        <OverviewGrid devices={devices} />
        <NetworkMap devices={devices} />
        <PeopleSection devices={devices} assignments={assignments} />
        {themeError && <p className="storage-notice" role="alert">{themeError}</p>}
        {storageError && <p className="storage-notice" role="alert">{storageError}</p>}
        <DevicesSection
          devices={devices}
          assignments={assignments}
          onAssignmentChange={(deviceId, personId) => {
            setAssignments((current) => ({ ...current, [deviceId]: personId }))
          }}
        />
        <PageFooter />
      </main>
    </div>
  )
}

export default App
