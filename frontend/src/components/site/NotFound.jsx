import { Link, useLocation } from 'react-router'
import { ArrowLeft, LayoutGrid, Search } from 'lucide-react'
import Button from '@/components/ui/Button'
import { LogoMark } from '@/components/brand/Logo'
import { usePalette } from './CommandPalette'
import { container } from './Page'

// Contenido 404 reutilizable (rutas desconocidas, herramienta o categoría inexistente).
export default function NotFound({ title = 'Esta página no existe… todavía', message, code = '404' }) {
  const { pathname } = useLocation()
  const { open } = usePalette()
  return (
    <section className="relative isolate overflow-hidden">
      <div className="bg-grid mask-fade-radial absolute inset-0 -z-10" aria-hidden="true" />
      <div className="absolute left-1/2 top-10 -z-10 size-96 -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />
      <div className={`${container} flex flex-col items-center py-20 text-center sm:py-28`}>
        <div className="relative motion-safe:animate-fade-up">
          <p className="font-display text-[7rem] leading-none font-bold tracking-tighter sm:text-[10rem]">
            <span className="text-gradient-brand">{code}</span>
          </p>
          <div className="absolute -right-6 -top-4 rounded-2xl border border-line bg-elevated/90 p-2 shadow-xl backdrop-blur motion-safe:animate-float sm:-right-10">
            <LogoMark className="size-10 motion-safe:animate-spin-slow" />
          </div>
        </div>

        <div className="mt-6 w-full max-w-md overflow-hidden rounded-xl border border-line bg-surface text-left font-mono text-xs shadow-sm motion-safe:animate-fade-up" style={{ animationDelay: '80ms' }}>
          <div className="border-b border-line px-3 py-2 text-subtle">terminal</div>
          <div className="space-y-1 p-3">
            <p className="truncate"><span className="text-brand-500">$</span> curl -I maat-tools{pathname}</p>
            <p className="text-accent-red">HTTP/1.1 {code} Not Found</p>
          </div>
        </div>

        <h1 className="mt-8 text-3xl font-bold sm:text-4xl motion-safe:animate-fade-up" style={{ animationDelay: '140ms' }}>{title}</h1>
        <p className="mt-3 max-w-lg text-muted motion-safe:animate-fade-up" style={{ animationDelay: '200ms' }}>
          {message || 'Puede que el enlace esté roto o que la herramienta se haya movido. Prueba a buscarla o vuelve al inicio.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 motion-safe:animate-fade-up" style={{ animationDelay: '260ms' }}>
          <Button as={Link} to="/" size="lg">
            <ArrowLeft className="size-4" aria-hidden="true" /> Volver al inicio
          </Button>
          <Button variant="secondary" size="lg" onClick={() => open()}>
            <Search className="size-4" aria-hidden="true" /> Buscar herramienta
          </Button>
          <Button as={Link} to="/herramientas" variant="ghost" size="lg">
            <LayoutGrid className="size-4" aria-hidden="true" /> Ver catálogo
          </Button>
        </div>
      </div>
    </section>
  )
}
