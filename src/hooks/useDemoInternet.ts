import { useState } from 'react'

function useDemoInternet() {
  const [connected, setConnected] = useState(true)

  function toggle() {
    setConnected((current) => !current)
  }

  return { connected, toggle }
}

export default useDemoInternet
