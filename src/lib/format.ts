import type { EventSummary, Profile } from './types'

const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

export const formatTime = (iso: string) => time.format(new Date(iso))

export function formatDate(iso: string) {
  const date = new Date(iso)
  const thisYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: thisYear ? undefined : 'numeric',
  })
}

// Adds the date when it isn't the same day as the call, like a show that ends after midnight.
export function formatTimeFrom(iso: string, callTime: string) {
  const sameDay = new Date(iso).toDateString() === new Date(callTime).toDateString()
  return sameDay ? formatTime(iso) : `${formatDate(iso)}, ${formatTime(iso)}`
}

export function mapsUrl({ venue_name, address }: Pick<EventSummary, 'venue_name' | 'address'>) {
  const query = [venue_name, address].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// datetime-local inputs use the browser's time zone with no offset
export function toLocalInput(iso: string) {
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

// Takes and returns a datetime-local value. Treating it as UTC keeps daylight saving out of it.
export function addHour(local: string) {
  const date = new Date(`${local}Z`)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() + 3_600_000).toISOString().slice(0, 16)
}

export const displayName = (profile: Pick<Profile, 'full_name' | 'email'>) =>
  profile.full_name || profile.email

// Supabase query errors are plain objects, not Error instances
export function errorMessage(error: unknown) {
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && message ? message : 'Something went wrong.'
}
