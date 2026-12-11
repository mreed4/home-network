import { useNetworkContext } from '../contexts/NetworkContext'

function RouterVisibilityToggle() {
  const { selectedNetwork, showRouter, toggleRouter } = useNetworkContext()
  if (selectedNetwork === 'dummy') return null

  return (
      <button type="button" className="router-toggle" role="switch" aria-checked={showRouter} onClick={toggleRouter}>
        <span className="router-toggle-track" aria-hidden="true"><span /></span>
        Show router
      </button>
  )
}

export default RouterVisibilityToggle
