import { Link } from 'react-router'
import EventFacts from '../components/EventFacts'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import PositionRow from '../components/PositionRow'
import { fetchUpcomingEvents } from '../lib/events'
import { useLoad } from '../lib/useLoad'

export default function Dashboard() {
  const { loading, data: events, error, reload } = useLoad(fetchUpcomingEvents)

  if (loading) return <Loading />

  return (
    <>
      <h1>Upcoming events</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      {events?.length === 0 && (
        <div className="card">
          <p className="muted">Nothing coming up yet.</p>
        </div>
      )}
      <div className="event-grid">
        {events?.map((event) => (
          <article key={event.id} className="card">
            <Link to={`/events/${event.id}`} className="event-link">
              <EventFacts event={event} />
            </Link>
            {event.positions.length > 0 && (
              <ul className="positions">
                {event.positions.map((position) => (
                  <PositionRow
                    key={position.id}
                    position={position}
                    eventName={event.name}
                    onChange={reload}
                  />
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
