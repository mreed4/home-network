import { useNetworkContext } from '../contexts/NetworkContext'
import useAddPersonForm from '../hooks/useAddPersonForm'
import AddPersonForm from './AddPersonForm'

function PeopleSection({ idPrefix = '', showAddPersonForm = true }: { idPrefix?: string; showAddPersonForm?: boolean }) {
  const { devices, people, assignments } = useNetworkContext()
  const addPersonForm = useAddPersonForm()

  return (
    <section className="people-section" aria-labelledby={`${idPrefix}people-title`}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">YOUR HOUSEHOLD</div>
          <h2 id={`${idPrefix}people-title`}>People</h2>
          <p>See who each device belongs to and update assignments below.</p>
        </div>
        {showAddPersonForm && <AddPersonForm state={addPersonForm} idPrefix={idPrefix} className="people-heading-action intro-person-form" />}
      </div>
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
