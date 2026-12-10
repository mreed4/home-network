import { useNetworkContext } from '../contexts/NetworkContext'

function PageFooter() {
  const { selectedNetwork, discovery } = useNetworkContext()
  return (
    <footer>
      <span><span className="footer-mark">✳</span> A calmer way to see your network.</span>
      <span>HOMEFIELD <span className="footer-divider">/</span> {selectedNetwork === 'dummy' ? 'DUMMY NETWORK' : discovery.snapshot?.networkName ?? 'ACTUAL NETWORK'}</span>
    </footer>
  )
}

export default PageFooter
