import { Link, Navigate, useLocation } from 'react-router'
import { ShieldOff } from 'lucide-react'
import Button from '@/components/ui/Button'
import { PageLoader } from '@/components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import { EmptyState, ErrorState } from './States'

export function RequireAuth({ children }) {
  const { user, loading, bootError, retry } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg">
        <PageLoader />
      </div>
    )
  }
  if (bootError && !user) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg bg-grid p-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface">
          <ErrorState error={bootError} onRetry={retry} title="No se pudo verificar la sesión" />
        </div>
      </div>
    )
  }
  if (!user) {
    const next = location.pathname + location.search
    return <Navigate to={`/admin/login?next=${encodeURIComponent(next)}`} replace />
  }
  return children
}

export function RequireRole({ role, children }) {
  const { user } = useAuth()
  if (user?.role !== role) {
    return (
      <EmptyState
        icon={ShieldOff}
        title="Acceso restringido"
        description="Tu rol no tiene permisos para ver esta sección. Contacta con un administrador si lo necesitas."
        action={
          <Button as={Link} to="/admin" variant="secondary" size="sm">
            Ir al dashboard
          </Button>
        }
      />
    )
  }
  return children
}
