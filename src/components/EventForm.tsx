import { useState, type FormEvent } from 'react'
import { saveEvent } from '../lib/admin'
import { addHour, errorMessage, toLocalInput } from '../lib/format'
import type { EventDetails, PositionType } from '../lib/types'
import LocationPicker from './LocationPicker'

type Props = {
  event: EventDetails | null
  types: PositionType[]
  onSaved: (id: string) => Promise<void> | void
}

function initialFields(event: EventDetails | null) {
  return {
    name: event?.name ?? '',
    organizer: event?.organizer ?? '',
    venue_name: event?.venue_name ?? '',
    address: event?.address ?? '',
    call_time: event ? toLocalInput(event.call_time) : '',
    start_time: event ? toLocalInput(event.start_time) : '',
    end_time: event ? toLocalInput(event.end_time) : '',
    needs: event?.needs ?? '',
    details: event?.details ?? '',
  }
}

export default function EventForm({ event, types, onSaved }: Props) {
  const [fields, setFields] = useState(() => initialFields(event))
  const [quantities, setQuantities] = useState<Record<number, string>>(() =>
    Object.fromEntries(
      types.map(({ id }) => {
        const position = event?.positions.find((p) => p.type.id === id)
        return [id, String(position?.quantity_needed ?? 0)]
      }),
    ),
  )
  // start and end follow along an hour later until someone sets them by hand
  const [manual, setManual] = useState({ start: Boolean(event), end: Boolean(event) })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const bind = (key: keyof typeof fields) => ({
    value: fields[key],
    onChange: (e: { target: { value: string } }) =>
      setFields((prev) => ({ ...prev, [key]: e.target.value })),
  })

  function setTime(key: 'call_time' | 'start_time' | 'end_time', value: string) {
    // clearing a time hands it back to the default
    const next = {
      start: key === 'start_time' ? value !== '' : manual.start,
      end: key === 'end_time' ? value !== '' : manual.end,
    }
    setManual(next)
    setFields((prev) => {
      const times = { ...prev, [key]: value }
      if (key === 'call_time' && !next.start) times.start_time = addHour(times.call_time)
      if (key !== 'end_time' && !next.end) times.end_time = addHour(times.start_time)
      return times
    })
  }

  const bindTime = (key: 'call_time' | 'start_time' | 'end_time') => ({
    type: 'datetime-local',
    required: true,
    // keeps the year to four digits
    max: '9999-12-31T23:59',
    value: fields[key],
    onChange: (e: { target: { value: string } }) => setTime(key, e.target.value),
  })

  function approvedCount(typeId: number) {
    const position = event?.positions.find((p) => p.type.id === typeId)
    return position?.assignments.filter((a) => a.status === 'approved').length ?? 0
  }

  async function save() {
    const call = new Date(fields.call_time)
    const start = new Date(fields.start_time)
    const end = new Date(fields.end_time)
    if (!fields.name.trim()) throw new Error('Enter a name.')
    if (call > start) throw new Error("Call time can't be after the event starts.")
    if (start >= end) throw new Error('The event has to end after it starts.')

    return saveEvent(
      {
        name: fields.name.trim(),
        organizer: fields.organizer.trim() || null,
        venue_name: fields.venue_name.trim() || null,
        address: fields.address.trim() || null,
        call_time: call.toISOString(),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        needs: fields.needs.trim() || null,
        details: fields.details.trim() || null,
      },
      Object.fromEntries(types.map(({ id }) => [id, Number(quantities[id])])),
      event?.id,
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setSaved(false)
    setError(null)
    try {
      const id = await save()
      setSaved(true)
      await onSaved(id)
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }

  return (
    <form className="card event-form" onSubmit={handleSubmit}>
      <label className="field-wide">
        Name
        <input required {...bind('name')} />
      </label>
      <LocationPicker
        name={fields.venue_name}
        address={fields.address}
        onPick={(venue_name, address) => setFields((prev) => ({ ...prev, venue_name, address }))}
      />
      <label>
        Venue
        <input {...bind('venue_name')} />
      </label>
      <label>
        Address
        <input {...bind('address')} />
      </label>
      <label>
        Organizer
        <input {...bind('organizer')} />
      </label>
      <label>
        Call time
        <input {...bindTime('call_time')} />
      </label>
      <label>
        Event start
        <input {...bindTime('start_time')} />
      </label>
      <label>
        Event end
        <input {...bindTime('end_time')} />
      </label>
      <fieldset className="field-wide quantities">
        <legend>Positions needed</legend>
        {types.map(({ id, name }) => (
          <label key={id}>
            {name}
            <input
              type="number"
              inputMode="numeric"
              required
              min={approvedCount(id)}
              max={99}
              value={quantities[id]}
              onChange={(e) => setQuantities((prev) => ({ ...prev, [id]: e.target.value }))}
            />
          </label>
        ))}
      </fieldset>
      <label className="field-wide">
        Needs
        <textarea rows={3} {...bind('needs')} />
      </label>
      <label className="field-wide">
        Additional details
        <textarea rows={5} {...bind('details')} />
      </label>
      <div className="field-wide form-actions">
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {saved && <p role="status">Saved.</p>}
        <button className="button" disabled={busy}>
          {busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  )
}
