import { useState } from 'react'

const storageKey = 'homefield-show-router'

function readVisibility(): { showRouter: boolean; error: string | null } {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null && saved !== 'true' && saved !== 'false') {
      return { showRouter: false, error: 'Could not load router visibility: invalid saved value.' }
    }
    return { showRouter: saved === 'true', error: null }
  } catch {
    return { showRouter: false, error: 'Could not load router visibility from browser storage.' }
  }
}

function useRouterVisibility() {
  const [state, setState] = useState(readVisibility)

  function toggleRouter() {
    const showRouter = !state.showRouter
    try {
      localStorage.setItem(storageKey, String(showRouter))
      setState({ showRouter, error: null })
    } catch {
      setState({ showRouter, error: 'Could not save router visibility to browser storage. This change may be lost on reload.' })
    }
  }

  return { showRouter: state.showRouter, routerVisibilityError: state.error, toggleRouter }
}

export default useRouterVisibility
