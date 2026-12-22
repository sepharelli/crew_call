import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type {
  CalendarEvent,
  EventFields,
  EventFile,
  EventSummary,
  Location,
  PendingRequest,
  PositionType,
  Profile,
  Role,
  Staffing,
} from './types'

const BUCKET = 'event-files'
const EVENT = 'event:events!inner (id, name, venue_name, address, call_time, start_time, end_time)'

export async function fetchPositionTypes(): Promise<PositionType[]> {
  const { data, error } = await supabase
    .from('position_types')
    .select('id, name, sort_order')
    .order('sort_order')
  if (error) throw error
  return data
}

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, role')
    .order('full_name')
    .order('email')
    .overrideTypes<Profile[], { merge: false }>()
  if (error) throw error
  return data
}

export async function fetchLocations(): Promise<Location[]> {
  const { data, error } = await supabase
    .from('locations')
    .select('id, name, address')
    .order('name')
  if (error) throw error
  return data
}

export async function saveLocation(fields: Omit<Location, 'id'>, id?: string) {
  const { error } = id
    ? await supabase.from('locations').update(fields).eq('id', id)
    : await supabase.from('locations').insert(fields)
  if (error?.code === '23505') {
    throw new Error(`There's already a saved location called ${fields.name}.`)
  }
  if (error) throw error
}

export async function deleteLocation(id: string) {
  const { error } = await supabase.from('locations').delete().eq('id', id)
  if (error) throw error
}

export async function saveEvent(
  fields: EventFields,
  quantities: Record<number, number>,
  id?: string,
): Promise<string> {
  const { data, error } = await supabase.rpc('save_event', {
    fields,
    quantities,
    target: id ?? null,
  })
  if (error) throw error
  return data
}

export async function deleteEvent(id: string, files: EventFile[]) {
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) throw error
  // the event is gone at this point, so a failure here just leaves unused files behind
  if (files.length > 0) {
    await supabase.storage.from(BUCKET).remove(files.map((file) => file.storage_path))
  }
}

export async function uploadFile(eventId: string, file: File) {
  // storage is picky about characters in paths, the real name is kept in event_files
  const safeName = file.name.replace(/[^\w.-]+/g, '_')
  const path = `${eventId}/${Date.now()}-${safeName}`

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file)
  if (uploadError) throw uploadError

  const { error } = await supabase
    .from('event_files')
    .insert({ event_id: eventId, storage_path: path, file_name: file.name })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw error
  }
}

export async function removeFile(file: EventFile) {
  const { error: storageError } = await supabase.storage.from(BUCKET).remove([file.storage_path])
  if (storageError) throw storageError
  const { error } = await supabase.from('event_files').delete().eq('id', file.id)
  if (error) throw error
}

export async function assignCrew(positionId: string, userId: string) {
  // they may already have a pending or denied request for this spot
  const { error } = await supabase
    .from('assignments')
    .upsert(
      { event_position_id: positionId, user_id: userId, status: 'approved' },
      { onConflict: 'event_position_id,user_id' },
    )
  if (error) throw error
}

export async function removeCrew(assignmentId: string) {
  const { error } = await supabase.from('assignments').delete().eq('id', assignmentId)
  if (error) throw error
}

function overlaps(a: EventSummary, b: EventSummary) {
  return (
    Date.parse(a.call_time) < Date.parse(b.end_time) &&
    Date.parse(b.call_time) < Date.parse(a.end_time)
  )
}

export async function fetchRequests(): Promise<PendingRequest[]> {
  const { data: requests, error } = await supabase
    .from('assignments')
    .select(
      `id, user_id, created_at,
      profile:profiles!assignments_user_id_fkey (full_name, email),
      position:event_positions!inner (
        quantity_needed,
        type:position_types (id, name, sort_order),
        assignments (status),
        ${EVENT}
      )`,
    )
    .eq('status', 'requested')
    .gte('position.event.end_time', new Date().toISOString())
    .order('created_at')
    .overrideTypes<Omit<PendingRequest, 'conflicts'>[], { merge: false }>()
  if (error) throw error
  if (requests.length === 0) return []

  const { data: booked, error: bookedError } = await supabase
    .from('assignments')
    .select(`user_id, position:event_positions!inner (${EVENT})`)
    .eq('status', 'approved')
    .in('user_id', [...new Set(requests.map((r) => r.user_id))])
    .overrideTypes<{ user_id: string; position: { event: EventSummary } }[], { merge: false }>()
  if (bookedError) throw bookedError

  return requests.map((request) => {
    const { event } = request.position
    // two positions on the same event is allowed, so that isn't a conflict
    const conflicts = booked
      .filter((b) => b.user_id === request.user_id)
      .map((b) => b.position.event)
      .filter((other) => other.id !== event.id && overlaps(other, event))
    const unique = new Map(conflicts.map((other) => [other.id, other]))
    return { ...request, conflicts: [...unique.values()] }
  })
}

type StaffingRow = EventSummary & {
  positions: { quantity_needed: number; assignments: { status: string }[] }[]
}

function staffing({ positions, ...event }: StaffingRow): CalendarEvent {
  let filled = 0
  let needed = 0
  for (const position of positions) {
    const approved = position.assignments.filter((a) => a.status === 'approved').length
    filled += Math.min(approved, position.quantity_needed)
    needed += position.quantity_needed
  }
  // an event that needs nobody counts as full
  const level: Staffing = filled >= needed ? 'full' : filled === 0 ? 'empty' : 'partial'
  return { ...event, staffing: level, filled, needed }
}

// overlap rather than containment, so a show running past the edge of the range still shows up
export async function fetchCalendarEvents(start: Date, end: Date): Promise<CalendarEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(
      `id, name, venue_name, address, call_time, start_time, end_time,
      positions:event_positions (quantity_needed, assignments (status))`,
    )
    .lt('call_time', end.toISOString())
    .gt('end_time', start.toISOString())
    .order('call_time')
    .overrideTypes<StaffingRow[], { merge: false }>()
  if (error) throw error
  return data.map(staffing)
}

export async function decideRequest(id: string, status: 'approved' | 'denied') {
  const { data, error } = await supabase
    .from('assignments')
    .update({ status })
    .eq('id', id)
    .eq('status', 'requested')
    .select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('This request was already decided or cancelled.')
}

export async function setRole(userId: string, role: Role) {
  const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
  if (error) throw error
}

async function callFunction(name: string, body: object, fallback: string) {
  const { error } = await supabase.functions.invoke(name, { body })
  if (error instanceof FunctionsHttpError) {
    const response = await error.context.json().catch(() => null)
    throw new Error(response?.error ?? fallback)
  }
  if (error) throw error
}

export const inviteUser = (email: string) =>
  callFunction('invite-user', { email }, "Couldn't send the invite.")

// Emails the crew member about an approved or denied request. The server doesn't
// know anyone's time zone, so call times in the email use the admin's.
export const notifyDecision = (assignmentId: string) =>
  callFunction(
    'notify-decision',
    {
      assignment_id: assignmentId,
      time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    "Couldn't send the email.",
  )
