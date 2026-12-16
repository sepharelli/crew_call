import { CalendarCheck, CalendarDays, Inbox, LayoutList, Users } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/auth-context'

const crewLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutList },
  { to: '/schedule', label: 'My Schedule', icon: CalendarCheck },
]

const adminLinks = [
  { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/admin/requests', label: 'Requests', icon: Inbox },
  { to: '/admin/users', label: 'Users', icon: Users },
]

export default function Layout() {
  const { profile, isAdmin, signOut } = useAuth()
  const links = isAdmin ? [...crewLinks, ...adminLinks] : crewLinks

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="logo">
            Crew Call
          </Link>
          <nav className="nav" aria-label="Main">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className="nav-link">
                <Icon size={20} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="account">
            <Link to="/profile" className="account-name">
              {profile?.full_name || 'Profile'}
            </Link>
            <button className="sign-out" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  )
}
