import { useThemeContext } from '../contexts/ThemeContext'
import NetworkSelector from './NetworkSelector'

function DashboardControls() {
  const { isDarkMode, toggleTheme } = useThemeContext()

  return (
    <div className="dashboard-controls">
        <button
          type="button"
          className="router-toggle theme-toggle"
          role="switch"
          aria-checked={isDarkMode}
          onClick={toggleTheme}
        >
          <span className="router-toggle-track" aria-hidden="true"><span /></span>
          Dark mode
        </button>
        <NetworkSelector />
    </div>
  )
}

export default DashboardControls
