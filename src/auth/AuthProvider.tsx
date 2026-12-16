import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { clearNeedsPassword, supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { AuthContext } from './auth-context'

type ProfileResult = { userId: string; profile: Profile | null; error: string | null }

async function fetchProfile(userId: string): Promise<ProfileResult> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, role')
    .eq('id', userId)
    .maybeSingle<Profile>()

  if (error) return { userId, profile: null, error: error.message }
  if (!data) return { userId, profile: null, error: 'No profile found for this account.' }
  return { userId, profile: data, error: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [result, setResult] = useState<ProfileResult | null>(null)

  const userId = session?.user.id

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!next) clearNeedsPassword()
      setSession(next)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let stale = false
    fetchProfile(userId).then((next) => {
      if (!stale) setResult(next)
    })
    return () => {
      stale = true
    }
  }, [userId])

  const reloadProfile = useCallback(async () => {
    if (userId) setResult(await fetchProfile(userId))
  }, [userId])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  // ignore a result left over from whoever was signed in before
  const current = result && result.userId === userId ? result : null
  const profile = current?.profile ?? null

  return (
    <AuthContext.Provider
      value={{
        loading: !ready || (Boolean(userId) && !current),
        session,
        profile,
        profileError: current?.error ?? null,
        isAdmin: profile?.role === 'admin',
        reloadProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
