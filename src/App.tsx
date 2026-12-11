import DashboardControls from './components/DashboardControls'
import NetworkView from './components/NetworkView'
import PageFooter from './components/PageFooter'
import { NetworkProvider } from './contexts/NetworkContext'
import { ThemeProvider, useThemeContext } from './contexts/ThemeContext'

function AppContent() {
  const { isDarkMode, themeError } = useThemeContext()

  return (
    <div className={`app-shell${isDarkMode ? ' theme-dark' : ''}`}>
      <main className="main">
        {themeError && <p className="storage-notice" role="alert">{themeError}</p>}
        <NetworkView navigationActions={<DashboardControls />} />
        <PageFooter />
      </main>
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <NetworkProvider>
        <AppContent />
      </NetworkProvider>
    </ThemeProvider>
  )
}

export default App
