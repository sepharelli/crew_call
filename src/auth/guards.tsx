import { Navigate, Outlet, useLocation } from 'react-router'
import AuthCard from '../components/AuthCard'
import Loading from '../components/Loading'
import { needsPassword } from '../lib/supabase'
import { useAuth } from './auth-context'

export function RequireAuth() {
  const { loading, session, profile, profileError, reloadProfile, signOut } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />

  if (!profile) {
    return (
      <AuthCard title="Couldn't load your profile">
        <p className="form-error">{profileError}</p>
        <button className="button" onClick={reloadProfile}>
          Try again
        </button>
        <button className="button button-plain" onClick={signOut}>
          Sign out
        </button>
      </AuthCard>
    )
  }

  const setupDone = !needsPassword() && Boolean(profile.full_name)
  if (!setupDone && location.pathname !== '/setup') return <Navigate to="/setup" replace />

  return <Outlet />
}

// Only hides the pages. The database policies are what block non-admins.
export function RequireAdmin() {
  const { isAdmin } = useAuth()
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />
}
