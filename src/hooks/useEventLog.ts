import { useCallback, useRef, useState } from 'react'
import { appendEvents, loadEvents, saveEvents } from '../data/networkEvents'
import type { EventDraft, SavedEvents } from '../data/networkEvents'

function detail(cause: unknown) {
  return cause instanceof Error ? cause.message : 'An unexpected storage error occurred.'
}

function readLog(): { saved: SavedEvents; error: string | null; canSave: boolean } {
  try {
    return { saved: loadEvents(), error: null, canSave: true }
  } catch (cause) {
    return {
      saved: { entries: [], showLive: true },
      error: `Could not load event history: ${detail(cause)} Existing storage will not be overwritten. New events are session-only.`,
      canSave: false,
    }
  }
}

function useEventLog() {
  const [state, setState] = useState(readLog)
  const current = useRef(state)

  const commit = useCallback((saved: SavedEvents) => {
    let error = current.current.error
    if (current.current.canSave) {
      try {
        saveEvents(saved)
        error = null
      } catch (cause) {
        error = `Could not save event history: ${detail(cause)} New changes may be lost on reload.`
      }
    }
    current.current = { ...current.current, saved, error }
    setState(current.current)
  }, [])

  const addEvents = useCallback((drafts: readonly EventDraft[]) => {
    if (drafts.length > 0) commit(appendEvents(current.current.saved, drafts))
  }, [commit])

  const toggleLive = useCallback(() => {
    commit({ ...current.current.saved, showLive: !current.current.saved.showLive })
  }, [commit])

  return { ...state.saved, error: state.error, addEvents, toggleLive }
}

export default useEventLog
