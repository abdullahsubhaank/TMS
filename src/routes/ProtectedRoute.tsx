import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { loading, user, isConfigured } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="route-loading"><span className="loading-orb" /> Restoring your workspace…</div>
  }

  // Local demo mode is deliberately available without credentials so the UI can be reviewed immediately.
  if (isConfigured && !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}
