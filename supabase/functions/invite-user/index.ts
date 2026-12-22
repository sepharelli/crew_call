import { callerClient, cors, reply, serviceClient } from '../_shared/http.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' })

  const { data: isAdmin, error: adminError } = await callerClient(req).rpc('is_admin')
  if (adminError || !isAdmin) return reply(403, { error: 'Only admins can invite people' })

  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email) return reply(400, { error: 'Enter an email address' })

  const { error } = await serviceClient().auth.admin.inviteUserByEmail(email)
  if (error) return reply(400, { error: error.message })

  return reply(200, { email })
})
