import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import ActionButton from '../components/ActionButton'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import { decideRequest, fetchRequests, notifyDecision } from '../lib/admin'
import { displayName, errorMessage, formatDate, formatTime, formatTimeFrom } from '../lib/format'
import type { EventSummary, PendingRequest } from '../lib/types'
import { useLoad } from '../lib/useLoad'

const timeWindow = (event: EventSummary) =>
  `${formatDate(event.call_time)}, ${formatTime(event.call_time)} – ${formatTimeFrom(event.end_time, event.call_time)}`

export default function Requests() {
  const { loading, data: requests, error, reload } = useLoad(fetchRequests)
  const [emailError, setEmailError] = useState<string | null>(null)

  async function handleDecided(request: PendingRequest) {
    setEmailError(null)
    await reload()
    try {
      await notifyDecision(request.id)
    } catch (e) {
      setEmailError(
        `Saved, but the email to ${displayName(request.profile)} didn't go out: ${errorMessage(e)}`,
      )
    }
  }

  if (loading) return <Loading />

  return (
    <>
      <h1>Requests</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      {emailError && (
        <p className="form-error" role="alert">
          {emailError}
        </p>
      )}
      {requests?.length === 0 && (
        <div className="card">
          <p className="muted">No pending requests.</p>
        </div>
      )}
      {requests && requests.length > 0 && (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Crew</th>
                <th>Position</th>
                <th>Event</th>
                <th>Requested</th>
                <th>
                  <span className="sr-only">Decision</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <RequestRow key={request.id} request={request} onDecided={handleDecided} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function RequestRow({
  request,
  onDecided,
}: {
  request: PendingRequest
  onDecided: (request: PendingRequest) => Promise<void>
}) {
  const { position, conflicts } = request
  const { event, type, quantity_needed } = position
  const name = displayName(request.profile)
  const filled = position.assignments.filter((a) => a.status === 'approved').length
  const full = filled >= quantity_needed

  const decide = (status: 'approved' | 'denied') => async () => {
    await decideRequest(request.id, status)
    await onDecided(request)
  }

  return (
    <tr>
      <td>
        <strong>{name}</strong>
        {conflicts.map((other) => (
          <p key={other.id} className="conflict">
            <TriangleAlert size={16} aria-hidden />
            <span>
              Already booked on <Link to={`/events/${other.id}`}>{other.name}</Link>,{' '}
              {timeWindow(other)}
            </span>
          </p>
        ))}
      </td>
      <td>
        <span className={full ? 'staffing' : 'staffing staffing-open'}>
          {type.name} {filled}/{quantity_needed}
        </span>
      </td>
      <td>
        <Link to={`/events/${event.id}`}>{event.name}</Link>
        <div className="muted">{timeWindow(event)}</div>
      </td>
      <td className="muted cell-date">{formatDate(request.created_at)}</td>
      <td>
        <div className="row-actions">
          {full ? (
            <span className="position-note">Full</span>
          ) : (
            <ActionButton
              className="button button-small"
              label={`Approve ${name} for ${type.name} on ${event.name}`}
              action={decide('approved')}
            >
              Approve
            </ActionButton>
          )}
          <ActionButton
            className="button button-small button-outline"
            label={`Deny ${name} for ${type.name} on ${event.name}`}
            action={decide('denied')}
          >
            Deny
          </ActionButton>
        </div>
      </td>
    </tr>
  )
}
