import type { Device } from '../data/devices'
import type { DeviceAssignments } from '../data/deviceAssignments'
import { people } from '../data/people'

type PeopleSectionProps = {
  devices: readonly Device[]
  assignments: DeviceAssignments
}

function PeopleSection({ devices, assignments }: PeopleSectionProps) {
  return (
    <section className="people-section" aria-labelledby="people-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">YOUR HOUSEHOLD</div>
          <h2 id="people-title">People</h2>
          <p>See who each device belongs to and update assignments below.</p>
        </div>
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
