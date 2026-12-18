import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const homeByRole = { patient: '/patient', pharmacy: '/pharmacy', admin: '/admin' }

export default function RequireAuth({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <main className="auth-route-loading" aria-live="polite">Checking your MedFinder session…</main>
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}${location.hash}` }} />
  if (user.role !== role) return <Navigate to={homeByRole[user.role] || '/'} replace />
  return children
}
