import { useState } from 'react'
import { isInternetProviderId } from '../data/internetProviders'
import type { InternetProviderId } from '../data/internetProviders'

const storageKey = 'homefield-internet-provider'

type ProviderState = {
  providerId: InternetProviderId
  error: string | null
}

function readProvider(): ProviderState {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === null) return { providerId: 'minternet', error: null }
    if (isInternetProviderId(saved)) return { providerId: saved, error: null }
    return { providerId: 'minternet', error: 'Could not load the saved internet provider: invalid value.' }
  } catch {
    return { providerId: 'minternet', error: 'Could not load the saved internet provider from browser storage.' }
  }
}

function useInternetProvider() {
  const [state, setState] = useState(readProvider)

  function selectProvider(providerId: InternetProviderId) {
    try {
      localStorage.setItem(storageKey, providerId)
      setState({ providerId, error: null })
    } catch {
      setState({ providerId, error: 'Could not save the internet provider to browser storage. The selection may reset on reload.' })
    }
  }

  return { ...state, selectProvider }
}

export default useInternetProvider
