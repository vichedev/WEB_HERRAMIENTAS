import { Component } from 'react'
import { RefreshCw, WifiOff, SearchX, TriangleAlert } from 'lucide-react'
import Button from '@/components/ui/Button'
import { cn } from '@/lib/cn'

// Estado de error de red/servidor con botón de reintento.
export function ErrorState({ error, onRetry, title, className, compact = false }) {
  const offline = !error?.status || error.status >= 500
  const heading = title || (offline ? 'No se pudo conectar con el servidor' : 'Algo salió mal')
  const detail = offline
    ? 'Puede que el servicio esté en mantenimiento o que tu conexión haya fallado. Inténtalo de nuevo en unos segundos.'
    : error?.message || 'Ha ocurrido un error inesperado.'

  if (compact) {
    return (
      <div role="alert" className={cn('flex items-center gap-3 rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm', className)}>
        <WifiOff className="size-4 shrink-0 text-accent-red" aria-hidden="true" />
        <span className="flex-1 text-muted">{heading}</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-medium text-brand-500 hover:underline cursor-pointer">
            <RefreshCw className="size-3.5" aria-hidden="true" /> Reintentar
          </button>
        )}
      </div>
    )
  }

  return (
    <div role="alert" className={cn('relative overflow-hidden rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-12 text-center', className)}>
      <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-accent-red/10 text-accent-red ring-1 ring-accent-red/20">
        <WifiOff className="size-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold">{heading}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{detail}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-6" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ icon: IconCmp = SearchX, title, children, action, className }) {
  return (
    <div className={cn('rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center', className)}>
      <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-surface-2 text-subtle ring-1 ring-line">
        <IconCmp className="size-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  )
}

export function ToolCardSkeleton({ featured = false }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface" aria-hidden="true">
      {featured && <div className="aspect-[16/9] animate-pulse bg-surface-2" />}
      <div className="p-5">
        <div className="flex items-center gap-3">
          <div className="size-11 animate-pulse rounded-xl bg-surface-2" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
        </div>
        <div className="mt-4 h-3 w-full animate-pulse rounded bg-surface-2" />
        <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-surface-2" />
        <div className="mt-5 h-5 w-24 animate-pulse rounded-full bg-surface-2" />
      </div>
    </div>
  )
}

export function CategoryCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5" aria-hidden="true">
      <div className="size-12 animate-pulse rounded-xl bg-surface-2" />
      <div className="mt-5 h-4 w-2/5 animate-pulse rounded bg-surface-2" />
      <div className="mt-3 h-3 w-full animate-pulse rounded bg-surface-2" />
      <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-surface-2" />
    </div>
  )
}

export function SkeletonGrid({ count = 6, featured = false, className }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)} role="status" aria-label="Cargando">
      {Array.from({ length: count }, (_, i) => <ToolCardSkeleton key={i} featured={featured} />)}
    </div>
  )
}

// Aísla fallos de un componente (p. ej. una herramienta) sin tumbar la página.
export class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="px-6 py-12 text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-accent-amber/15 text-accent-amber">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </div>
        <h3 className="font-semibold">Esta herramienta ha fallado al cargar</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">Recarga la página o inténtalo más tarde.</p>
        <Button variant="secondary" size="sm" className="mt-5" onClick={() => this.setState({ error: null })}>
          <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
        </Button>
      </div>
    )
  }
}
