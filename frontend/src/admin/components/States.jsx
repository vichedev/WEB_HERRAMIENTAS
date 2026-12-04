import { AlertTriangle, Inbox, RotateCw, WifiOff } from 'lucide-react'
import Button from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { isNetworkError } from '../lib/format'

export function EmptyState({ icon: IconCmp = Inbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-2xl bg-brand-500/20 blur-xl" aria-hidden="true" />
        <div className="relative grid size-14 place-items-center rounded-2xl border border-line bg-surface-2 text-brand-500">
          <IconCmp className="size-6" aria-hidden="true" />
        </div>
      </div>
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, title, className }) {
  const offline = isNetworkError(error)
  const IconCmp = offline ? WifiOff : AlertTriangle
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-accent-red/30 bg-accent-red/10 text-accent-red">
        <IconCmp className="size-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-fg">
        {title || (offline ? 'No se pudo conectar con el servidor' : 'Error al cargar los datos')}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted">
        {offline ? 'Comprueba que la API esté en marcha e inténtalo de nuevo.' : error?.message || 'Ha ocurrido un error inesperado.'}
      </p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCw className="size-4" /> Reintentar
        </Button>
      )}
    </div>
  )
}

export function Skeleton({ className, ...props }) {
  return <div className={cn('animate-pulse rounded-lg bg-surface-2', className)} aria-hidden="true" {...props} />
}

// Filas esqueleto para tablas: <TableSkeleton rows={6} cols={5} />
export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div role="status" aria-label="Cargando" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3.5">
          <Skeleton className="size-9 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          {Array.from({ length: Math.max(0, cols - 2) }, (_, c) => (
            <Skeleton key={c} className="hidden h-3.5 w-16 md:block" />
          ))}
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>
  )
}
