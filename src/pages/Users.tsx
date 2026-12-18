import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import ActionButton from '../components/ActionButton'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import { fetchProfiles, inviteUser, setRole } from '../lib/admin'
import { displayName, errorMessage } from '../lib/format'
import type { Profile } from '../lib/types'
import { useLoad } from '../lib/useLoad'

export default function Users() {
  const { profile } = useAuth()
  const { loading, data: users, error, reload } = useLoad(fetchProfiles)

  if (loading) return <Loading />

  return (
    <>
      <h1>Users</h1>
      {error && <LoadError message={error} onRetry={reload} />}
      <div className="side-form">
        <InviteForm onInvited={reload} />
        {users && (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>
                    <span className="sr-only">Change role</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      {user.full_name ? (
                        <strong>{user.full_name}</strong>
                      ) : (
                        <span className="muted">Hasn't set up yet</span>
                      )}
                    </td>
                    <td>{user.email}</td>
                    <td>{user.phone && <a href={`tel:${user.phone}`}>{user.phone}</a>}</td>
                    <td>{user.role === 'admin' ? 'Admin' : 'Crew'}</td>
                    <td>
                      <div className="row-actions">
                        {user.id === profile?.id ? (
                          <span className="position-note">You</span>
                        ) : (
                          <RoleButton user={user} onChange={reload} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

function RoleButton({ user, onChange }: { user: Profile; onChange: () => Promise<void> }) {
  const name = displayName(user)
  const promote = user.role === 'crew'

  return (
    <ActionButton
      className="button button-small button-outline"
      label={promote ? `Make ${name} an admin` : `Make ${name} crew`}
      action={async () => {
        const question = promote
          ? `Make ${name} an admin? They'll be able to edit events and manage users.`
          : `Make ${name} crew? They'll lose admin access.`
        if (!window.confirm(question)) return
        await setRole(user.id, promote ? 'admin' : 'crew')
        await onChange()
      }}
    >
      {promote ? 'Make admin' : 'Make crew'}
    </ActionButton>
  )
}

function InviteForm({ onInvited }: { onInvited: () => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [invited, setInvited] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInvited(null)
    try {
      await inviteUser(email.trim())
      setInvited(email.trim())
      setEmail('')
      await onInvited()
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Invite crew</h2>
      <label>
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {invited && <p role="status">Invite sent to {invited}.</p>}
      <button className="button" disabled={busy}>
        {busy ? 'Sending…' : 'Send invite'}
      </button>
    </form>
  )
}
