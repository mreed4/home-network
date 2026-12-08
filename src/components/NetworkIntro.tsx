import { CircleHelp, Wifi } from 'lucide-react'

function NetworkIntro() {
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
          <div><span>NETWORK</span><strong>My home network</strong></div>
        </div>
      </section>

      <div className="demo-notice">
        <CircleHelp size={17} />
        <p><strong>You’re exploring a demo.</strong> Devices and network details are examples, not live data.</p>
      </div>
    </>
  )
}

export default NetworkIntro
