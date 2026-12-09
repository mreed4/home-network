import { useEffect, useState } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'

const messages = [
  'Knocking on digital doors...',
  'Checking who’s home...',
  'The devices are playing hide-and-seek...',
  'Following the trail of blinking lights...',
  'Gathering the network’s familiar faces...',
]

function ScanProgress() {
  const { discovery } = useNetworkContext()
  const startedAt = discovery.scanTiming?.startedAt
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    if (startedAt === undefined) return
    setNow(performance.now())
    const interval = setInterval(() => setNow(performance.now()), 1000)
    return () => clearInterval(interval)
  }, [startedAt])

  if (!discovery.scanTiming) return null
  const elapsedSeconds = Math.max(0, Math.floor((now - discovery.scanTiming.startedAt) / 1000))
  const remaining = Math.max(0, discovery.scanTiming.estimatedSeconds - elapsedSeconds)
  const message = messages[Math.floor(elapsedSeconds / 6) % messages.length]

  return (
    <div className="scan-progress">
      <span role="status" aria-atomic="true">
        {message}{remaining === 0 && ' Taking longer than estimated; still scanning.'}
      </span>
      {remaining > 0 && <span aria-live="off">
        Estimated time remaining: about {remaining} {remaining === 1 ? 'second' : 'seconds'}
      </span>}
    </div>
  )
}

export default ScanProgress
