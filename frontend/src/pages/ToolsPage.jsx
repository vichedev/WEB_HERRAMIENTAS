import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { LayoutGrid, Search, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'
import { cn } from '@/lib/cn'
import { ToolGrid } from '@/components/site/ToolCard'
import { Breadcrumbs, Container, Eyebrow, PageHero } from '@/components/site/Page'
import { EmptyState, ErrorState, SkeletonGrid } from '@/components/site/States'
import { asList, safeColor, tint, useCategories, useDocumentTitle } from '@/components/site/helpers'

function Chip({ active, onClick, children, color, count }) {
  const c = color ? safeColor(color) : null
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition cursor-pointer',
        active ? 'border-transparent text-fg' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg',
      )}
      style={active ? { backgroundColor: c ? tint(c, 16) : 'var(--surface-2)', boxShadow: `inset 0 0 0 1px ${c ? tint(c, 45) : 'var(--line-strong)'}` } : undefined}
    >
      {children}
      {count != null && <span className="font-mono text-xs text-subtle">{count}</span>}
    </button>
  )
}

export default function ToolsPage() {
  const [params, setParams] = useSearchParams()
  const urlSearch = params.get('search') ?? ''
  const category = params.get('categoria') ?? ''
  const cats = useCategories()
  const catList = asList(cats.data)
  const activeCat = catList.find((c) => c.slug === category)

  useDocumentTitle(activeCat ? `Herramientas de ${activeCat.name}` : 'Todas las herramientas')

  // Entrada local con debounce hacia ?search=
  const [q, setQ] = useState(urlSearch)
  const lastPushed = useRef(urlSearch)
  useEffect(() => {
    if (urlSearch !== lastPushed.current) {
      lastPushed.current = urlSearch
      setQ(urlSearch)
    }
  }, [urlSearch])
  useEffect(() => {
    const v = q.trim()
    if (v === urlSearch.trim()) return
    const t = setTimeout(() => {
      lastPushed.current = v
      setParams((p) => {
        const n = new URLSearchParams(p)
        if (v) n.set('search', v)
        else n.delete('search')
        return n
      }, { replace: true })
    }, 250)
    return () => clearTimeout(t)
  }, [q, urlSearch, setParams])

  const setCategory = (slug) => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (slug) n.set('categoria', slug)
      else n.delete('categoria')
      return n
    }, { replace: true })
  }

  const clearAll = () => {
    lastPushed.current = ''
    setQ('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const { data, loading, error, reload } = useFetch(
    () => api.get('/tools', { params: { search: urlSearch.trim() || undefined, category: category || undefined } }),
    [urlSearch, category],
  )
  const tools = asList(data)
  const hasFilters = !!(urlSearch || category)

  return (
    <>
      <PageHero glow={activeCat ? tint(activeCat.color, 18) : undefined}>
        <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Herramientas' }]} />
        <div className="mt-6 max-w-3xl">
          <Eyebrow>Catálogo</Eyebrow>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">
            {activeCat ? (
              <>Herramientas de <span style={{ color: safeColor(activeCat.color) }}>{activeCat.name}</span></>
            ) : (
              <>Todas las <span className="text-gradient-brand">herramientas</span></>
            )}
          </h1>
          <p className="mt-4 text-lg text-muted">
            Busca por nombre, descripción o etiqueta y filtra por categoría. Todo gratis y directamente en tu navegador.
          </p>
        </div>

        <div className="mt-8 max-w-2xl" role="search">
          <label htmlFor="tools-search" className="sr-only">Buscar herramientas</label>
          <div className="relative flex items-center rounded-2xl border border-line-strong bg-surface shadow-sm transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
            <Search className="ml-4 size-5 shrink-0 text-subtle" aria-hidden="true" />
            <input
              id="tools-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && q && (e.preventDefault(), setQ(''))}
              placeholder="Buscar: subred, hash, uuid, geolocalización…"
              className="h-13 min-w-0 flex-1 bg-transparent px-3 text-base text-fg placeholder:text-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              autoComplete="off"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} className="mr-2 grid size-9 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-fg cursor-pointer" aria-label="Borrar búsqueda">
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </PageHero>

      <Container className="py-10">
        {/* Filtros de categoría */}
        <div className="-mx-4 mb-8 sm:mx-0" role="group" aria-label="Filtrar por categoría">
          <div className="max-sm:mask-fade-x scrollbar-none flex gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:overflow-visible sm:px-0">
            <Chip active={!category} onClick={() => setCategory('')}>
              <LayoutGrid className="size-4" aria-hidden="true" /> Todas
            </Chip>
            {cats.loading && !catList.length &&
              [0, 1, 2].map((i) => <span key={i} className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-surface-2" aria-hidden="true" />)}
            {catList.map((c) => (
              <Chip key={c.id ?? c.slug} active={category === c.slug} onClick={() => setCategory(category === c.slug ? '' : c.slug)} color={c.color} count={c.toolCount}>
                <Icon name={c.icon} className="size-4" style={{ color: safeColor(c.color) }} aria-hidden="true" />
                {c.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mb-5 flex min-h-8 items-center justify-between gap-4 text-sm text-muted" aria-live="polite">
          <span>
            {loading && !tools.length ? 'Cargando…' : error ? '' : (
              <>
                <span className="font-semibold text-fg">{tools.length}</span> {tools.length === 1 ? 'herramienta' : 'herramientas'}
                {urlSearch && <> para “<span className="text-fg">{urlSearch}</span>”</>}
                {activeCat && <> en <span className="text-fg">{activeCat.name}</span></>}
              </>
            )}
          </span>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <X className="size-4" aria-hidden="true" /> Limpiar filtros
            </Button>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !tools.length ? (
          <SkeletonGrid count={6} />
        ) : tools.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No encontramos herramientas con esos filtros' : 'Todavía no hay herramientas'}
            action={hasFilters && <Button variant="secondary" onClick={clearAll}>Limpiar filtros</Button>}
          >
            {hasFilters ? 'Prueba con otro término de búsqueda o selecciona otra categoría.' : 'Vuelve pronto: el catálogo está creciendo.'}
          </EmptyState>
        ) : (
          <div className={cn('transition-opacity duration-200', loading && 'opacity-60')}>
            <ToolGrid tools={tools} animate={false} />
          </div>
        )}
      </Container>
    </>
  )
}
