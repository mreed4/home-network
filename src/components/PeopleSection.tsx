import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNetworkContext } from '../contexts/NetworkContext'

function PeopleSection() {
  const { devices, people, assignments, peopleError, canEditPeople, addPerson } = useNetworkContext()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = addPerson(name)
    setError(result)
    if (!result) setName('')
  }

  return (
    <section className="people-section" aria-labelledby="people-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">YOUR HOUSEHOLD</div>
          <h2 id="people-title">People</h2>
          <p>See who each device belongs to and update assignments below.</p>
        </div>
      </div>
      <form className="add-person-form" onSubmit={handleSubmit}>
        <label htmlFor="person-name">Add a person</label>
        <div className="add-person-controls">
          <input id="person-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" maxLength={80} disabled={!canEditPeople} aria-describedby={error ? 'person-error' : undefined} />
          <button type="submit" disabled={!canEditPeople}>Add person</button>
        </div>
      </form>
      {(peopleError || error) && <p className="storage-notice" id="person-error" role="alert">{peopleError || error}</p>}
      <div className="people-grid">
        {people.map((person) => {
          const count = devices.filter((device) => assignments[device.id] === person.id).length
          return (
            <div className="person-card" key={person.id}>
              <span className="person-avatar" aria-hidden="true">{person.name.charAt(0)}</span>
              <div><strong>{person.name}</strong><small>{count} {count === 1 ? 'device' : 'devices'}</small></div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default PeopleSection
