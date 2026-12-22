import { sendEmail } from '../_shared/email.ts'
import { callerClient, cors, reply } from '../_shared/http.ts'

type Assignment = {
  status: 'requested' | 'approved' | 'denied'
  profile: { full_name: string | null; email: string }
  position: {
    type: { name: string }
    event: {
      id: string
      name: string
      venue_name: string | null
      address: string | null
      call_time: string
    }
  }
}

function formatCall(iso: string, timeZone: unknown) {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }
  const zone = typeof timeZone === 'string' && timeZone ? timeZone : 'UTC'
  try {
    return new Date(iso).toLocaleString('en-US', { ...options, timeZone: zone })
  } catch {
    return new Date(iso).toLocaleString('en-US', { ...options, timeZone: 'UTC' })
  }
}

function write({ status, profile, position }: Assignment, timeZone: unknown) {
  const { type, event } = position
  const approved = status === 'approved'
  const site = Deno.env.get('SITE_URL')?.replace(/\/+$/, '')
  const where = [event.venue_name, event.address].filter(Boolean).join(', ')

  const lines = [
    profile.full_name ? `Hi ${profile.full_name},` : 'Hi,',
    '',
    approved
      ? `You're on ${type.name} for ${event.name}.`
      : `Your request for ${type.name} on ${event.name} wasn't approved.`,
    '',
    `Call time: ${formatCall(event.call_time, timeZone)}`,
  ]
  if (where) lines.push(`Location: ${where}`)
  if (site) {
    lines.push('', approved ? `Event details: ${site}/events/${event.id}` : `Other open spots: ${site}`)
  }

  return {
    to: profile.email,
    subject: approved
      ? `You're booked: ${type.name} on ${event.name}`
      : `Not approved: ${type.name} on ${event.name}`,
    text: lines.join('\n'),
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' })

  const caller = callerClient(req)
  const { data: isAdmin, error: adminError } = await caller.rpc('is_admin')
  if (adminError || !isAdmin) return reply(403, { error: 'Only admins can send these' })

  const body = await req.json().catch(() => null)
  if (typeof body?.assignment_id !== 'string') return reply(400, { error: 'Missing assignment_id' })

  const { data: assignment, error } = await caller
    .from('assignments')
    .select(
      `status,
      profile:profiles!assignments_user_id_fkey (full_name, email),
      position:event_positions!inner (
        type:position_types (name),
        event:events!inner (id, name, venue_name, address, call_time)
      )`,
    )
    .eq('id', body.assignment_id)
    .maybeSingle()
    .overrideTypes<Assignment, { merge: false }>()
  if (error) return reply(400, { error: error.message })
  if (!assignment) return reply(404, { error: 'This request no longer exists' })
  if (assignment.status === 'requested') return reply(409, { error: 'Not decided yet' })

  try {
    await sendEmail(write(assignment, body.time_zone))
  } catch (e) {
    return reply(502, { error: e instanceof Error ? e.message : 'Sending failed' })
  }
  return reply(200, { sent: true })
})
