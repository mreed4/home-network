import { CircleHelp, Wifi } from 'lucide-react'
import { useNetworkContext } from '../contexts/NetworkContext'

function NetworkIntro() {
  const { selectedNetwork } = useNetworkContext()
  const isDummy = selectedNetwork === 'dummy'

  return (
    <>
      <section className="intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> NETWORK OVERVIEW</div>
          <h1>A little more connected<span className="heading-period">.</span></h1>
          <p>A clearer picture of everything on your home network.</p>
        </div>
        <div className="intro-badge">
          <span className="intro-badge-icon"><Wifi size={20} /></span>
          <div><span>NETWORK</span><strong>{isDummy ? 'Dummy network' : 'Actual network'}</strong></div>
        </div>
      </section>

      <div className="demo-notice">
        <CircleHelp size={17} />
        {isDummy
          ? <p><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</p>
          : <p><strong>No network is connected.</strong> Network details will appear here when an integration is added.</p>}
      </div>
    </>
  )
}

export default NetworkIntro
