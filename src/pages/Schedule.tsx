import { useCallback } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import ActionButton from '../components/ActionButton'
import EventFacts from '../components/EventFacts'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import { cancelRequest, fetchSchedule } from '../lib/events'
import type { ScheduleEntry } from '../lib/types'
import { useLoad } from '../lib/useLoad'

// One card per event, since someone can hold two positions on the same show.
function groupByEvent(entries: ScheduleEntry[]) {
  const groups = new Map<string, ScheduleEntry[]>()
  for (const entry of entries) {
    const { id } = entry.position.event
    groups.set(id, [...(groups.get(id) ?? []), entry])
  }
  return [...groups.values()]
}

export default function Schedule() {
  const { profile } = useAuth()
  const userId = profile?.id ?? ''
  const load = useCallback(() => fetchSchedule(userId), [userId])
  const { loading, data: entries, error, reload } = useLoad(load)

  if (loading) return <Loading />

  const approved = groupByEvent(entries?.filter((e) => e.status === 'approved') ?? [])
  const pending = groupByEvent(entries?.filter((e) => e.status === 'requested') ?? [])

  return (
    <>
      <h1>My Schedule</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      {entries && (
        <>
          {approved.length === 0 && (
            <div className="card">
              <p className="muted">
                You're not booked on anything yet. <Link to="/">See upcoming events</Link>
              </p>
            </div>
          )}
          <div className="event-grid">
            {approved.map((group) => {
              const { event } = group[0].position
              return (
                <article key={event.id} className="card">
                  <Link to={`/events/${event.id}`} className="event-link">
                    <EventFacts event={event} />
                  </Link>
                  <p className="my-positions">
                    {group.map((entry) => entry.position.type.name).join(', ')}
                  </p>
                </article>
              )
            })}
          </div>

          <h2 className="section-title">Pending requests</h2>
          {pending.length === 0 && <p className="muted">No pending requests.</p>}
          <div className="event-grid">
            {pending.map((group) => {
              const { event } = group[0].position
              return (
                <article key={event.id} className="card">
                  <Link to={`/events/${event.id}`} className="event-link">
                    <EventFacts event={event} />
                  </Link>
                  <ul className="positions">
                    {group.map(({ id, position }) => (
                      <li key={id} className="position">
                        <span className="staffing">{position.type.name}</span>
                        <span className="position-note">Requested</span>
                        <ActionButton
                          className="button button-small button-outline"
                          label={`Cancel ${position.type.name} request for ${event.name}`}
                          action={async () => {
                            await cancelRequest(id)
                            await reload()
                          }}
                        >
                          Cancel
                        </ActionButton>
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
