import { Link } from 'react-router'
import { ArrowUp, Heart, Search } from 'lucide-react'
import Logo from '@/components/brand/Logo'
import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'
import { cn } from '@/lib/cn'
import { usePalette } from './CommandPalette'
import { asList, modKey, safeColor, useCategories } from './helpers'

function ApiStatus() {
  const { data, loading, error } = useFetch(() => api.get('/health'), [])
  const ok = !error && data?.status === 'ok'
  const label = loading ? 'Comprobando servicio…' : ok ? 'Todos los sistemas operativos' : 'Servicio no disponible'
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted" role="status">
      <span className="relative flex size-2">
        {ok && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
        <span className={cn('relative inline-flex size-2 rounded-full', loading ? 'bg-subtle' : ok ? 'bg-emerald-500' : 'bg-accent-red')} />
      </span>
      {label}
    </span>
  )
}

const colTitle = 'mb-4 font-mono text-[0.7rem] tracking-wider text-subtle uppercase'
const linkCls = 'text-sm text-muted transition-colors hover:text-fg'

export default function Footer() {
  const { open } = usePalette()
  const cats = useCategories()
  const list = asList(cats.data).slice(0, 6)
  const year = new Date().getFullYear()

  return (
    <footer className="relative mt-24 border-t border-line bg-surface/40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500/60 to-transparent" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" aria-label="MAAT-TOOLS, inicio" className="inline-block rounded-lg"><Logo /></Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Una caja de herramientas online y gratuita para administradores de redes, equipos de seguridad y
              desarrolladores. Abre el navegador, resuelve y sigue con lo tuyo.
            </p>
            <div className="mt-5"><ApiStatus /></div>
          </div>

          <div>
            <h2 className={colTitle}>Categorías</h2>
            <ul className="space-y-2.5">
              {cats.loading && !list.length && [0, 1, 2, 3].map((i) => <li key={i} className="h-4 w-28 animate-pulse rounded bg-surface-2" aria-hidden="true" />)}
              {cats.error && <li className="text-sm text-subtle">No disponibles ahora mismo</li>}
              {list.map((c) => (
                <li key={c.id ?? c.slug}>
                  <Link to={`/categoria/${c.slug}`} className={cn(linkCls, 'inline-flex items-center gap-2')}>
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: safeColor(c.color) }} aria-hidden="true" />
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className={colTitle}>Explorar</h2>
            <ul className="space-y-2.5">
              <li><Link to="/" className={linkCls}>Inicio</Link></li>
              <li><Link to="/herramientas" className={linkCls}>Todas las herramientas</Link></li>
              <li><Link to="/#categorias" className={linkCls}>Categorías</Link></li>
              <li><Link to="/#como-funciona" className={linkCls}>Cómo funciona</Link></li>
            </ul>
          </div>

          <div>
            <h2 className={colTitle}>Atajos</h2>
            <ul className="space-y-3 text-sm text-muted">
              <li className="flex items-center gap-2">
                <kbd className="kbd">{modKey}</kbd><kbd className="kbd">K</kbd>
                <span>Abrir buscador</span>
              </li>
              <li className="flex items-center gap-2">
                <kbd className="kbd">/</kbd>
                <span>Buscar rápido</span>
              </li>
            </ul>
            <button type="button" onClick={() => open()} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand-500 hover:underline cursor-pointer">
              <Search className="size-4" aria-hidden="true" /> Buscar una herramienta
            </button>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 text-xs text-subtle sm:flex-row sm:items-center">
          <p>© {year} MAAT-TOOLS. Todas las herramientas son gratuitas.</p>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              Hecho con <Heart className="size-3.5 fill-accent-red text-accent-red" aria-label="cariño" /> para la comunidad
            </span>
            <Link to="/admin" className="hover:text-fg" rel="nofollow">Acceso</Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:border-line-strong hover:text-fg cursor-pointer"
              aria-label="Volver arriba"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
