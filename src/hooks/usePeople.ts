import { useRef, useState } from 'react'
import { household, loadPeople, savePeople } from '../data/people'
import type { Person } from '../data/people'

type PeopleState = {
  people: Person[]
  error: string | null
  canEdit: boolean
}

function initialPeople(key?: string, defaults: readonly Person[] = [household]): PeopleState {
  try {
    return { people: loadPeople(key, defaults), error: null, canEdit: true }
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'An unexpected error occurred.'
    return { people: [...defaults], error: `Could not load saved people: ${detail}`, canEdit: false }
  }
}

function usePeople(key?: string, defaults?: readonly Person[]) {
  const [state, setState] = useState(() => initialPeople(key, defaults))
  const peopleRef = useRef(state.people)

  function addPerson(input: string): string | null {
    const name = input.trim()
    if (!name) return 'Enter a name.'
    if (name.length > 80 || /[\x00-\x1f\x7f]/.test(name)) return 'Enter a name of at most 80 characters without control characters.'
    if (peopleRef.current.some((person) => person.name.toLowerCase() === name.toLowerCase())) {
      return 'A person with this name already exists.'
    }
    if (!state.canEdit) return 'Saved people could not be loaded. Refresh to retry.'
    try {
      const person = { id: crypto.randomUUID(), name }
      if (peopleRef.current.some((existing) => existing.id === person.id)) {
        throw new Error('Could not generate a unique person ID. Please try again.')
      }
      const people = [...peopleRef.current, person]
      savePeople(people, key)
      peopleRef.current = people
      setState({ people, error: null, canEdit: true })
      return null
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'An unexpected error occurred.'
      return `Could not save the person: ${detail}`
    }
  }

  return { people: state.people, peopleError: state.error, canEditPeople: state.canEdit, addPerson }
}

export default usePeople
