import { useState } from 'react'

type NoticeKind = 'scan' | 'internet' | 'device-status' | 'name-lookup' | 'network-name'

function readDismissal(kind: NoticeKind): { key: string | null; error: string | null } {
  try {
    const saved = localStorage.getItem(`homefield-dismissed-${kind}-notice`)
    if (saved === null) return { key: null, error: null }
    const value: unknown = JSON.parse(saved)
    const valid = kind !== 'scan' ? typeof value === 'string' && value.length > 0
      : Array.isArray(value) && value.length === 3 &&
      (value[0] === 'actual' || value[0] === 'dummy') &&
      (value[1] === null && value[2] === null ||
        typeof value[1] === 'string' && value[1].length > 0 &&
        typeof value[2] === 'string' && Number.isFinite(Date.parse(value[2])))
    if (!valid) {
      return { key: null, error: `Could not load ${kind} notice dismissal: invalid saved value.` }
    }
    return { key: JSON.stringify(value), error: null }
  } catch {
    return { key: null, error: `Could not load ${kind} notice dismissal from browser storage.` }
  }
}

function useNoticeDismissal(noticeKey: string, kind: NoticeKind = 'scan') {
  const [state, setState] = useState(() => readDismissal(kind))

  function dismiss() {
    try {
      localStorage.setItem(`homefield-dismissed-${kind}-notice`, noticeKey)
      setState({ key: noticeKey, error: null })
    } catch {
      setState({ key: noticeKey, error: `Could not save ${kind} notice dismissal to browser storage. The notice may return on reload.` })
    }
  }

  return { dismissed: state.key === noticeKey, error: state.error, dismiss }
}

export default useNoticeDismissal
