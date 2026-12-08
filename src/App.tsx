import AppHeader from './components/AppHeader'
import Breadcrumb from './components/Breadcrumb'
import NetworkView from './components/NetworkView'
import PageFooter from './components/PageFooter'
import { NetworkProvider } from './contexts/NetworkContext'
import { ThemeProvider, useThemeContext } from './contexts/ThemeContext'

function AppContent() {
  const { isDarkMode, themeError } = useThemeContext()

  return (
    <div className={`app-shell${isDarkMode ? ' theme-dark' : ''}`}>
      <AppHeader />
      <main className="main">
        <Breadcrumb />
        {themeError && <p className="storage-notice" role="alert">{themeError}</p>}
        <NetworkView />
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
