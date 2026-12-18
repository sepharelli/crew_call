import { useCallback } from 'react'
import { Download } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/auth-context'
import ActionButton from '../components/ActionButton'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import PositionRow from '../components/PositionRow'
import { fetchEvent, getFileUrl } from '../lib/events'
import { displayName, formatDate, formatTime, formatTimeFrom, mapsUrl } from '../lib/format'
import type { EventFile } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import NotFound from './NotFound'

export default function EventDetail() {
  const { id = '' } = useParams()
  return <Detail key={id} id={id} />
}

async function download(file: EventFile) {
  window.location.assign(await getFileUrl(file.storage_path, file.file_name))
}

function Detail({ id }: { id: string }) {
  const { isAdmin } = useAuth()
  const load = useCallback(() => fetchEvent(id), [id])
  const { loading, data: event, error, reload } = useLoad(load)

  if (loading) return <Loading />
  if (!event) return error ? <LoadError message={error} onRetry={reload} /> : <NotFound />

  return (
    <>
      <p className="event-date">{formatDate(event.call_time)}</p>
      <div className="page-head">
        <h1>{event.name}</h1>
        {isAdmin && (
          <Link to={`/admin/events/${id}/edit`} className="button button-small button-outline">
            Edit
          </Link>
        )}
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      <div className="event-detail">
        <section className="card">
          <dl className="facts">
            <div className="fact-call">
              <dt>Call time</dt>
              <dd>{formatTime(event.call_time)}</dd>
            </div>
            <div>
              <dt>Event start</dt>
              <dd>{formatTimeFrom(event.start_time, event.call_time)}</dd>
            </div>
            <div>
              <dt>Event end</dt>
              <dd>{formatTimeFrom(event.end_time, event.call_time)}</dd>
            </div>
            {(event.venue_name || event.address) && (
              <div className="fact-wide">
                <dt>Location</dt>
                <dd>
                  {event.address && event.venue_name}
                  <a href={mapsUrl(event)} target="_blank" rel="noreferrer">
                    {event.address || event.venue_name}
                  </a>
                </dd>
              </div>
            )}
            {event.organizer && (
              <div className="fact-wide">
                <dt>Organizer</dt>
                <dd>{event.organizer}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="card">
          <h2>Crew</h2>
          {event.positions.length === 0 && <p className="muted">No positions set yet.</p>}
          <ul className="positions">
            {event.positions.map((position) => {
              const crew = position.assignments.filter((a) => a.status === 'approved')
              return (
                <PositionRow
                  key={position.id}
                  position={position}
                  eventName={event.name}
                  ended={event.ended}
                  onChange={reload}
                >
                  <p className="position-crew">
                    {crew.map((a) => displayName(a.profile)).join(', ') ||
                      'Nobody yet'}
                  </p>
                </PositionRow>
              )
            })}
          </ul>
        </section>

        <section className="card">
          <h2>Needs</h2>
          <p className={event.needs ? 'event-text' : 'muted'}>{event.needs || 'None listed.'}</p>
          <h2>Additional details</h2>
          <p className={event.details ? 'event-text' : 'muted'}>
            {event.details || 'None listed.'}
          </p>
        </section>

        <section className="card">
          <h2>Files</h2>
          {event.files.length === 0 && <p className="muted">No files yet.</p>}
          <ul className="files">
            {event.files.map((file) => (
              <li key={file.id}>
                <ActionButton
                  className="file-link"
                  label={`Download ${file.file_name}`}
                  action={() => download(file)}
                >
                  <Download size={18} aria-hidden />
                  <span>{file.file_name}</span>
                </ActionButton>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
