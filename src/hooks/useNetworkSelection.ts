import { useState } from 'react'

export type NetworkSelection = 'dummy' | 'actual'
const storageKey = 'homefield-network'

function readSelection(): { selected: NetworkSelection; error: string | null } {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null && saved !== 'dummy' && saved !== 'actual') {
      return { selected: 'actual', error: 'Could not load the saved network selection: invalid value.' }
    }
    return { selected: saved ?? 'actual', error: null }
  } catch {
    return { selected: 'actual', error: 'Could not load the network selection from browser storage.' }
  }
}

function useNetworkSelection() {
  const [state, setState] = useState(readSelection)

  function setSelectedNetwork(selected: NetworkSelection) {
    try {
      localStorage.setItem(storageKey, selected)
      setState({ selected, error: null })
    } catch {
      setState({ selected, error: 'Could not save the network selection to browser storage.' })
    }
  }

  return { selectedNetwork: state.selected, selectionError: state.error, setSelectedNetwork }
}

export default useNetworkSelection
