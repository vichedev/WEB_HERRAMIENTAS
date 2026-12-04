import { cn } from '@/lib/cn'

export function Spinner({ className }) {
  return (
    <span
      role="status"
      aria-label="Cargando"
      className={cn('inline-block size-5 animate-spin rounded-full border-2 border-line-strong border-t-brand-500', className)}
    />
  )
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner className="size-8" />
    </div>
  )
}
