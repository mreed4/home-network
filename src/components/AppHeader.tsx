import { Moon, Network, Sun } from 'lucide-react'
import NetworkSelector from './NetworkSelector'
import type { NetworkSelection } from './NetworkSelector'

type AppHeaderProps = {
  isDarkMode: boolean
  onToggleDarkMode: () => void
  selectedNetwork: NetworkSelection
  onSelectNetwork: (network: NetworkSelection) => void
}

function AppHeader({ isDarkMode, onToggleDarkMode, selectedNetwork, onSelectNetwork }: AppHeaderProps) {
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
        <NetworkSelector selected={selectedNetwork} onSelect={onSelectNetwork} />
      </div>
    </header>
  )
}

export default AppHeader
