import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import AuthCard from '../components/AuthCard'
import { clearNeedsPassword, needsPassword, supabase } from '../lib/supabase'

// Where invite and reset links end up. Asks for whatever the account is still missing.
export default function Setup() {
  const { profile, reloadProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [askPassword] = useState(needsPassword)
  const [askProfile] = useState(!profile?.full_name)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!profile || (!askPassword && !askProfile)) return <Navigate to="/" replace />
  const userId = profile.id

  async function save() {
    if (askPassword && password !== confirm) return "Passwords don't match."
    if (askProfile && !fullName.trim()) return 'Enter your name.'

    // needsPassword is already cleared if this is a retry after the profile save failed
    if (askPassword && needsPassword()) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) return error.message
      clearNeedsPassword()
    }

    if (askProfile) {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim(), phone: phone.trim() || null })
        .eq('id', userId)
      if (error) return error.message
      await reloadProfile()
    }

    return null
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const problem = await save()
    setError(problem)
    setBusy(false)
    if (!problem) navigate('/', { replace: true })
  }

  return (
    <AuthCard title={askProfile ? 'Set up your account' : 'Choose a new password'}>
      <p className="muted">Signed in as {profile.email}</p>
      <form onSubmit={handleSubmit}>
        {askProfile && (
          <>
            <label>
              Full name
              <input
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
            <label>
              Phone (optional)
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          </>
        )}
        {askPassword && (
          <>
            <label>
              Password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
      <button className="button button-plain" onClick={signOut}>
        Sign out
      </button>
    </AuthCard>
  )
}
