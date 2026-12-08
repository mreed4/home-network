import { useState } from 'react'
import AppHeader from './components/AppHeader'
import Breadcrumb from './components/Breadcrumb'
import NetworkView from './components/NetworkView'
import PageFooter from './components/PageFooter'
import useDeviceAssignments from './hooks/useDeviceAssignments'
import useTheme from './hooks/useTheme'
import type { NetworkSelection } from './components/NetworkSelector'

function App() {
  const { isDarkMode, themeError, toggleTheme } = useTheme()
  const { assignments, setAssignments, storageError } = useDeviceAssignments()
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkSelection>('dummy')

  return (
    <div className={`app-shell${isDarkMode ? ' theme-dark' : ''}`}>
      <AppHeader
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleTheme}
        selectedNetwork={selectedNetwork}
        onSelectNetwork={setSelectedNetwork}
      />
      <main className="main">
        <Breadcrumb />
        {themeError && <p className="storage-notice" role="alert">{themeError}</p>}
        <NetworkView
          network={selectedNetwork}
          assignments={assignments}
          storageError={storageError}
          onAssignmentChange={(deviceId, personId) => {
            setAssignments((current) => ({ ...current, [deviceId]: personId }))
          }}
        />
        <PageFooter network={selectedNetwork} />
      </main>
    </div>
  )
}

export default App
