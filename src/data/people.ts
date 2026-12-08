export type Person = {
  id: string
  name: string
}

export const household: Person = { id: 'household', name: 'Household' }

const storageKey = 'homefield-people'

export function loadPeople(key = storageKey, defaults: readonly Person[] = [household]): Person[] {
  const saved = localStorage.getItem(key)
  if (saved === null) return [...defaults]
  const value: unknown = JSON.parse(saved)
  if (!Array.isArray(value)) throw new Error('Saved people have an invalid format.')
  const ids = new Set<string>()
  const names = new Set<string>()
  const result = value.map((entry: unknown): Person => {
    if (typeof entry !== 'object' || entry === null || !('id' in entry) || !('name' in entry) ||
      typeof entry.id !== 'string' || entry.id.length === 0 || typeof entry.name !== 'string' ||
      entry.name.trim() !== entry.name || entry.name.length === 0 || entry.name.length > 80 ||
      /[\x00-\x1f\x7f]/.test(entry.name) || ids.has(entry.id) || names.has(entry.name.toLowerCase())) {
      throw new Error('Saved people contain an invalid or duplicate entry.')
    }
    ids.add(entry.id)
    names.add(entry.name.toLowerCase())
    return { id: entry.id, name: entry.name }
  })
  if (!result.some((person) => person.id === household.id && person.name === household.name)) {
    throw new Error('Saved people must include Household.')
  }
  return result
}

export function savePeople(people: readonly Person[], key = storageKey): void {
  localStorage.setItem(key, JSON.stringify(people))
}
