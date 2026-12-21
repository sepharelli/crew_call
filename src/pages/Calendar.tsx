import type { EventClickArg, EventContentArg, EventSourceFuncArg } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import LoadError from '../components/LoadError'
import { fetchCalendarEvents } from '../lib/admin'
import { errorMessage } from '../lib/format'
import type { CalendarEvent } from '../lib/types'

const plugins = [dayGridPlugin, timeGridPlugin]

const legend = [
  { level: 'full', label: 'Fully staffed' },
  { level: 'partial', label: 'Partly staffed' },
  { level: 'empty', label: 'Nobody yet' },
]

function toCalendar(event: CalendarEvent) {
  return {
    id: event.id,
    title: event.name,
    start: event.call_time,
    end: event.end_time,
    url: `/events/${event.id}`,
    classNames: [`cal-${event.staffing}`],
    extendedProps: { filled: event.filled, needed: event.needed },
  }
}

function renderEvent({ event, timeText }: EventContentArg) {
  const { filled, needed } = event.extendedProps as Pick<CalendarEvent, 'filled' | 'needed'>
  return (
    <div className="cal-event">
      {timeText && <span className="cal-event-time">{timeText}</span>}
      <span className="cal-event-title">{event.title}</span>
      {needed > 0 && (
        <span className="cal-event-staffing">
          {filled}/{needed}
        </span>
      )}
    </div>
  )
}

export default function Calendar() {
  const navigate = useNavigate()
  const calendar = useRef<FullCalendar>(null)
  const [error, setError] = useState<string | null>(null)

  const loadEvents = useCallback(async ({ start, end }: EventSourceFuncArg) => {
    try {
      const events = await fetchCalendarEvents(start, end)
      setError(null)
      return events.map(toCalendar)
    } catch (err) {
      setError(errorMessage(err))
      throw err
    }
  }, [])

  const refetch = useCallback(() => calendar.current?.getApi().refetchEvents(), [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refetch()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refetch])

  // events get a url so they're real links, but stay inside the app instead of a full reload
  const onEventClick = ({ event, jsEvent }: EventClickArg) => {
    if (jsEvent.metaKey || jsEvent.ctrlKey || jsEvent.shiftKey) return
    jsEvent.preventDefault()
    navigate(`/events/${event.id}`)
  }

  return (
    <>
      <div className="page-head">
        <h1>Calendar</h1>
        <Link to="/admin/events/new" className="button button-small">
          New event
        </Link>
      </div>
      {error && <LoadError message={error} onRetry={refetch} />}
      <ul className="cal-legend">
        {legend.map(({ level, label }) => (
          <li key={level}>
            <span className={`cal-swatch cal-${level}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>
      <div className="card calendar">
        <FullCalendar
          ref={calendar}
          plugins={plugins}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek',
          }}
          buttonText={{ today: 'Today', month: 'Month', week: 'Week' }}
          height="auto"
          events={loadEvents}
          eventContent={renderEvent}
          eventClick={onEventClick}
          eventDisplay="block"
          dayMaxEvents={4}
          allDaySlot={false}
          nowIndicator
          views={{
            timeGridWeek: { slotDuration: '01:00:00', scrollTime: '08:00:00' },
          }}
        />
      </div>
    </>
  )
}
