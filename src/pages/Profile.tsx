import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { supabase } from '../lib/supabase'

export default function Profile() {
  const { profile, reloadProfile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  if (!profile) return null
  const userId = profile.id

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaved(false)
    if (!fullName.trim()) {
      setError('Enter your name.')
      return
    }
    setBusy(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() || null })
      .eq('id', userId)
    if (!error) await reloadProfile()
    setError(error?.message ?? null)
    setSaved(!error)
    setBusy(false)
  }

  return (
    <>
      <h1>Profile</h1>
      <form className="card profile-form" onSubmit={handleSubmit}>
        <p className="muted">
          {profile.email} · {profile.role === 'admin' ? 'Admin' : 'Crew'}
        </p>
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
          Phone
          <input
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {saved && <p role="status">Saved.</p>}
        <button className="button" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </>
  )
}
