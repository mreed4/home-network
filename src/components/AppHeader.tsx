import { Moon, Network, Sun } from 'lucide-react'
import { useThemeContext } from '../contexts/ThemeContext'
import NetworkSelector from './NetworkSelector'

function AppHeader() {
  const { isDarkMode, toggleTheme } = useThemeContext()

  return (
    <header className="topbar">
      <div className="brand"><span className="brand-mark"><Network size={20} strokeWidth={2.2} /></span><span>homefield<span className="brand-period">.</span></span></div>
      <div className="topbar-right">
        <span className="topbar-label">YOUR NETWORK, AT A GLANCE</span>
        <button
          type="button"
          className="theme-toggle"
          aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={isDarkMode}
          onClick={toggleTheme}
        >
          {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          <span className="theme-toggle-label">{isDarkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <NetworkSelector />
      </div>
    </header>
  )
}

export default AppHeader
