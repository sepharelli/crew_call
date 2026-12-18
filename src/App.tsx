import { Route, Routes } from 'react-router'
import { RequireAdmin, RequireAuth } from './auth/guards'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import EventDetail from './pages/EventDetail'
import EventEditor from './pages/EventEditor'
import ForgotPassword from './pages/ForgotPassword'
import Locations from './pages/Locations'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Placeholder from './pages/Placeholder'
import Profile from './pages/Profile'
import Requests from './pages/Requests'
import Schedule from './pages/Schedule'
import Setup from './pages/Setup'
import Users from './pages/Users'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route element={<RequireAuth />}>
        <Route path="/setup" element={<Setup />} />
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<RequireAdmin />}>
            <Route path="calendar" element={<Placeholder title="Calendar" />} />
            <Route path="requests" element={<Requests />} />
            <Route path="users" element={<Users />} />
            <Route path="locations" element={<Locations />} />
            <Route path="events/new" element={<EventEditor />} />
            <Route path="events/:id/edit" element={<EventEditor />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
