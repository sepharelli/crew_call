import { reply, serviceClient } from '../_shared/http.ts'

const BUCKET = 'event-files'

// Called by the remove-old-files cron job. There's no signed in user, so it checks a shared secret.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' })
  const secret = Deno.env.get('CRON_SECRET')
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return reply(401, { error: 'Bad or missing secret' })
  }

  const supabase = serviceClient()
  let removed = 0

  while (true) {
    const { data, error } = await supabase.rpc('leftover_event_files')
    if (error) {
      console.error(error)
      return reply(500, { error: error.message, removed })
    }
    const paths: string[] = data
    if (paths.length === 0) break

    const { data: gone, error: removeError } = await supabase.storage.from(BUCKET).remove(paths)
    if (removeError) {
      console.error(removeError)
      return reply(500, { error: removeError.message, removed })
    }
    // the same names would come back forever
    if (gone.length === 0) return reply(500, { error: 'Nothing could be removed', removed })
    removed += gone.length
  }

  console.log(`removed ${removed} files`)
  return reply(200, { removed })
})
