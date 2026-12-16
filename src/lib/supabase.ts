import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY, see .env.example')
}

// Email links come back with their result in the hash. The client clears it
// once it has the session, so read it first.
const hash = new URLSearchParams(window.location.hash.slice(1))

export const linkError = hash.get('error_description')

const NEEDS_PASSWORD = 'crewcall:needs-password'

if (hash.has('access_token') && ['invite', 'recovery'].includes(hash.get('type') ?? '')) {
  localStorage.setItem(NEEDS_PASSWORD, '1')
}

// Kept in localStorage so a refresh can't skip choosing a password.
export const needsPassword = () => localStorage.getItem(NEEDS_PASSWORD) !== null
export const clearNeedsPassword = () => localStorage.removeItem(NEEDS_PASSWORD)

export const supabase = createClient(url, anonKey)
