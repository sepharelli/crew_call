import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ActionButton from '../components/ActionButton'
import CrewPanel from '../components/CrewPanel'
import EventForm from '../components/EventForm'
import FilesPanel from '../components/FilesPanel'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import { deleteEvent, fetchPositionTypes, fetchProfiles } from '../lib/admin'
import { fetchEvent } from '../lib/events'
import { useLoad } from '../lib/useLoad'
import NotFound from './NotFound'

export default function EventEditor() {
  const { id } = useParams()
  return id ? <EditEvent key={id} id={id} /> : <NewEvent />
}

function NewEvent() {
  const navigate = useNavigate()
  const { loading, data: types, error, reload } = useLoad(fetchPositionTypes)

  if (loading) return <Loading />

  return (
    <>
      <h1>New event</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      {types && (
        <div className="editor">
          <EventForm
            event={null}
            types={types}
            onSaved={(id) => navigate(`/admin/events/${id}/edit`, { replace: true })}
          />
          <section className="card">
            <h2>Crew and files</h2>
            <p className="muted">Create the event first, then you can assign crew and add files.</p>
          </section>
        </div>
      )}
    </>
  )
}

function EditEvent({ id }: { id: string }) {
  const navigate = useNavigate()
  const load = useCallback(
    () => Promise.all([fetchEvent(id), fetchPositionTypes(), fetchProfiles()]),
    [id],
  )
  const { loading, data, error, reload } = useLoad(load)

  if (loading) return <Loading />
  if (!data) return <LoadError message={error ?? ''} onRetry={reload} />
  const [event, types, people] = data
  if (!event) return <NotFound />

  return (
    <>
      <div className="page-head">
        <h1>Edit event</h1>
        <Link to={`/events/${id}`} className="button button-small button-outline">
          View event
        </Link>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      <div className="editor">
        <EventForm event={event} types={types} onSaved={reload} />
        <div className="editor-side">
          <CrewPanel positions={event.positions} people={people} onChange={reload} />
          <FilesPanel eventId={id} files={event.files} onChange={reload} />
          <section className="card">
            <h2>Delete event</h2>
            <p className="muted">Removes the event with its crew, requests and files.</p>
            <ActionButton
              className="button button-small button-danger"
              label={`Delete ${event.name}`}
              action={async () => {
                if (!window.confirm(`Delete ${event.name}? This can't be undone.`)) return
                await deleteEvent(id, event.files)
                navigate('/', { replace: true })
              }}
            >
              Delete
            </ActionButton>
          </section>
        </div>
      </div>
    </>
  )
}
