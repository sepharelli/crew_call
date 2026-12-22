import { useState } from 'react'
import { assignCrew, notifyDecision, removeCrew } from '../lib/admin'
import { displayName, errorMessage } from '../lib/format'
import type { CrewPosition, Profile } from '../lib/types'
import ActionButton from './ActionButton'

type Props = { positions: CrewPosition[]; people: Profile[]; onChange: () => Promise<void> }

export default function CrewPanel({ positions, people, onChange }: Props) {
  const [emailError, setEmailError] = useState<string | null>(null)

  async function handleAssigned(position: CrewPosition, userId: string) {
    setEmailError(null)
    await onChange()
    // only people who asked for the spot get an email
    const request = position.assignments.find((a) => a.user_id === userId)
    if (!request) return
    try {
      await notifyDecision(request.id)
    } catch (e) {
      setEmailError(
        `Assigned, but the email to ${displayName(request.profile)} didn't go out: ${errorMessage(e)}`,
      )
    }
  }

  return (
    <section className="card">
      <h2>Crew</h2>
      {positions.length === 0 && (
        <p className="muted">Set how many of each position you need and save first.</p>
      )}
      {positions.map((position) => (
        <PositionCrew
          key={position.id}
          position={position}
          people={people}
          onChange={onChange}
          onAssigned={handleAssigned}
        />
      ))}
      {emailError && (
        <p className="form-error" role="alert">
          {emailError}
        </p>
      )}
    </section>
  )
}

function PositionCrew({
  position,
  people,
  onChange,
  onAssigned,
}: {
  position: CrewPosition
  people: Profile[]
  onChange: () => Promise<void>
  onAssigned: (position: CrewPosition, userId: string) => Promise<void>
}) {
  const [picked, setPicked] = useState('')
  const { type, quantity_needed } = position
  const crew = position.assignments.filter((a) => a.status === 'approved')
  const open = crew.length < quantity_needed
  const available = people.filter((p) => !crew.some((a) => a.user_id === p.id))

  return (
    <div className="crew-position">
      <h3 className={open ? 'staffing staffing-open' : 'staffing'}>
        {type.name} {crew.length}/{quantity_needed}
      </h3>
      {crew.map((assignment) => {
        const name = displayName(assignment.profile)
        return (
          <div key={assignment.id} className="panel-row">
            <span className="panel-name">{name}</span>
            <ActionButton
              className="button button-small button-outline"
              label={`Take ${name} off ${type.name}`}
              action={async () => {
                if (!window.confirm(`Take ${name} off ${type.name}?`)) return
                await removeCrew(assignment.id)
                await onChange()
              }}
            >
              Remove
            </ActionButton>
          </div>
        )
      })}
      {open && (
        <div className="panel-row">
          <select
            aria-label={`Who to assign to ${type.name}`}
            value={picked}
            onChange={(e) => setPicked(e.target.value)}
          >
            <option value="">Pick someone…</option>
            {available.map((person) => (
              <option key={person.id} value={person.id}>
                {displayName(person)}
              </option>
            ))}
          </select>
          <ActionButton
            className="button button-small"
            label={`Assign to ${type.name}`}
            action={async () => {
              if (!picked) throw new Error('Pick someone first.')
              await assignCrew(position.id, picked)
              setPicked('')
              await onAssigned(position, picked)
            }}
          >
            Assign
          </ActionButton>
        </div>
      )}
    </div>
  )
}
