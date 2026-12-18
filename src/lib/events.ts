import { supabase } from './supabase'
import type { DashboardEvent, EventDetails, Position, ScheduleEntry } from './types'

const SUMMARY = 'id, name, venue_name, address, call_time, start_time, end_time'

// Drops positions the event doesn't need and puts the rest in PM, Video, Audio, Lighting order.
function tidyPositions<P extends Pick<Position, 'quantity_needed' | 'type'>>(positions: P[]) {
  return positions
    .filter((p) => p.quantity_needed > 0)
    .sort((a, b) => a.type.sort_order - b.type.sort_order)
}

export async function fetchUpcomingEvents(): Promise<DashboardEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(
      `${SUMMARY},
      positions:event_positions (
        id, quantity_needed,
        type:position_types (id, name, sort_order),
        assignments (id, status, user_id)
      )`,
    )
    .gte('end_time', new Date().toISOString())
    .order('call_time')
    .overrideTypes<DashboardEvent[], { merge: false }>()

  if (error) throw error
  return data.map((event) => ({ ...event, positions: tidyPositions(event.positions) }))
}

export async function fetchEvent(id: string): Promise<EventDetails | null> {
  // assignments points at profiles twice (user_id and decided_by), so name the key to follow
  const { data, error } = await supabase
    .from('events')
    .select(
      `${SUMMARY}, organizer, needs, details,
      positions:event_positions (
        id, quantity_needed,
        type:position_types (id, name, sort_order),
        assignments (
          id, status, user_id,
          profile:profiles!assignments_user_id_fkey (full_name, email)
        )
      ),
      files:event_files (id, storage_path, file_name)`,
    )
    .eq('id', id)
    .order('created_at', { referencedTable: 'files' })
    .maybeSingle()
    .overrideTypes<Omit<EventDetails, 'ended'>, { merge: false }>()

  // 22P02 means the id in the url isn't a uuid
  if (error?.code === '22P02') return null
  if (error) throw error
  if (!data) return null
  return {
    ...data,
    positions: tidyPositions(data.positions),
    ended: new Date(data.end_time) < new Date(),
  }
}

export async function fetchSchedule(userId: string): Promise<ScheduleEntry[]> {
  const { data, error } = await supabase
    .from('assignments')
    .select(
      `id, status,
      position:event_positions!inner (
        type:position_types (id, name, sort_order),
        event:events!inner (${SUMMARY})
      )`,
    )
    .eq('user_id', userId)
    .in('status', ['approved', 'requested'])
    .gte('position.event.end_time', new Date().toISOString())
    .overrideTypes<ScheduleEntry[], { merge: false }>()

  if (error) throw error
  return data.sort(
    (a, b) =>
      Date.parse(a.position.event.call_time) - Date.parse(b.position.event.call_time) ||
      a.position.type.sort_order - b.position.type.sort_order,
  )
}

export async function requestPosition(positionId: string, userId: string) {
  const { error } = await supabase
    .from('assignments')
    .insert({ event_position_id: positionId, user_id: userId, status: 'requested' })
  // 23505 is a duplicate, so it was already requested from another tab
  if (error && error.code !== '23505') throw error
}

export async function cancelRequest(assignmentId: string) {
  // An admin is allowed to delete approved rows, so check it's still pending
  const { error } = await supabase
    .from('assignments')
    .delete()
    .eq('id', assignmentId)
    .eq('status', 'requested')
  if (error) throw error
}

export async function getFileUrl(path: string, fileName: string) {
  const { data, error } = await supabase.storage
    .from('event-files')
    .createSignedUrl(path, 60, { download: fileName })
  if (error) throw error
  return data.signedUrl
}
