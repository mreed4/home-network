import { useState } from 'react'

const storageKey = 'homefield-dismissed-scan-notice'

function readDismissal(): { key: string | null; error: string | null } {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === null) return { key: null, error: null }
    const value: unknown = JSON.parse(saved)
    if (!Array.isArray(value) || value.length !== 3 ||
      (value[0] !== 'actual' && value[0] !== 'dummy') ||
      !(value[1] === null && value[2] === null ||
        typeof value[1] === 'string' && value[1].length > 0 &&
        typeof value[2] === 'string' && Number.isFinite(Date.parse(value[2])))) {
      return { key: null, error: 'Could not load scan notice dismissal: invalid saved value.' }
    }
    return { key: JSON.stringify(value), error: null }
  } catch {
    return { key: null, error: 'Could not load scan notice dismissal from browser storage.' }
  }
}

function useScanNotice(noticeKey: string) {
  const [state, setState] = useState(readDismissal)

  function dismiss() {
    try {
      localStorage.setItem(storageKey, noticeKey)
      setState({ key: noticeKey, error: null })
    } catch {
      setState({ key: noticeKey, error: 'Could not save scan notice dismissal to browser storage. The notice may return on reload.' })
    }
  }

  return { dismissed: state.key === noticeKey, error: state.error, dismiss }
}

export default useScanNotice
