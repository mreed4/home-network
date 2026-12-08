import { Moon, Network, Sun } from 'lucide-react'

type AppHeaderProps = {
  isDarkMode: boolean
  onToggleDarkMode: () => void
}

function AppHeader({ isDarkMode, onToggleDarkMode }: AppHeaderProps) {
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
          onClick={onToggleDarkMode}
        >
          {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          <span className="theme-toggle-label">{isDarkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <span className="sample-pill"><span /> Sample workspace</span>
      </div>
    </header>
  )
}

export default AppHeader
