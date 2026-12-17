import { Clock, MapPin } from 'lucide-react'
import { formatDate, formatTime } from '../lib/format'
import type { EventSummary } from '../lib/types'

export default function EventFacts({ event }: { event: EventSummary }) {
  const venue = event.venue_name || event.address

  return (
    <>
      <p className="event-date">{formatDate(event.call_time)}</p>
      <h2>{event.name}</h2>
      <p className="event-fact">
        <Clock size={18} aria-hidden />
        Call {formatTime(event.call_time)}
      </p>
      {venue && (
        <p className="event-fact">
          <MapPin size={18} aria-hidden />
          {venue}
        </p>
      )}
    </>
  )
}
