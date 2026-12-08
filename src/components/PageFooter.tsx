import type { NetworkSelection } from './NetworkSelector'

function PageFooter({ network }: { network: NetworkSelection }) {
  return (
    <footer>
      <span><span className="footer-mark">✳</span> A calmer way to see your network.</span>
      <span>HOMEFIELD <span className="footer-divider">/</span> {network === 'dummy' ? 'DUMMY NETWORK' : 'ACTUAL NETWORK'}</span>
    </footer>
  )
}

export default PageFooter
