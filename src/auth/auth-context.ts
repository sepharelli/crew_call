import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from '../lib/types'

export type AuthState = {
  loading: boolean
  session: Session | null
  profile: Profile | null
  profileError: string | null
  isAdmin: boolean
  reloadProfile: () => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth needs to be inside AuthProvider')
  return value
}
