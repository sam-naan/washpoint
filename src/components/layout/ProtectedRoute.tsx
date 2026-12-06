import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Skeleton } from '@/components/ui'
import type { Role } from '@/types'

/** UX-level guard only. Real enforcement is Row Level Security in Postgres. */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { session, profile, loading, role, justSignedOut } = useAuth()
  const loc = useLocation()
  if (loading || (session && !profile)) return <div className="p-8"><Skeleton className="h-8 w-48" /><Skeleton className="mt-4 h-64 w-full" /></div>
  if (!session) return justSignedOut ? <Navigate to="/" replace /> : <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (profile?.suspended) return <div className="p-8 text-center"><h1 className="text-xl font-semibold">Account suspended</h1><p className="mt-2 text-muted">Contact support if you believe this is an error.</p></div>
  if (roles && !(role && roles.includes(role))) return <Navigate to="/" replace />
  return <Outlet />
}
