import { lazy, Suspense } from 'react'
import { cn } from '@/lib/cn'

// Icono lucide por nombre en kebab-case (p. ej. "network", "shield-check").
// Si el nombre no existe usa "wrench". El mapa de iconos se carga en un chunk
// separado para no inflar el bundle inicial; mientras tanto se reserva el hueco.
// La lista completa de nombres está en '@/components/ui/iconNames' (solo admin).
const IconImpl = lazy(() => import('./IconImpl.jsx'))

export default function Icon({ name, className, size, ...props }) {
  const box = size ? { width: size, height: size } : undefined
  return (
    <Suspense fallback={<span aria-hidden="true" className={cn('inline-block shrink-0', className && /(^|\s)size-/.test(className) ? className : cn('size-6', className))} style={box} />}>
      <IconImpl name={name} className={className} size={size} {...props} />
    </Suspense>
  )
}
