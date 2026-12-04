import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowDown, ArrowRight, ArrowUp, CornerDownLeft, House, LayoutGrid, Search, SearchX, X } from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { openExternalTool } from '@/lib/toolLink'
import { Spinner } from '@/components/ui/Spinner'
import Icon from '@/components/ui/Icon'
import { asList, safeColor, tint, useCategories } from './helpers'
import { ErrorState } from './States'

const PaletteContext = createContext({ open: () => {}, close: () => {}, isOpen: false })

// Abre el buscador desde cualquier parte del sitio público: const { open } = usePalette(); open('dns')
export const usePalette = () => useContext(PaletteContext)

const isTypingTarget = (el) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export function PaletteProvider({ children }) {
  const [state, setState] = useState({ isOpen: false, query: '' })
  const open = useCallback((query = '') => setState({ isOpen: true, query: typeof query === 'string' ? query : '' }), [])
  const close = useCallback(() => setState((s) => ({ ...s, isOpen: false })), [])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault()
        setState((s) => (s.isOpen ? { ...s, isOpen: false } : { isOpen: true, query: '' }))
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault()
        setState({ isOpen: true, query: '' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value = useMemo(() => ({ open, close, isOpen: state.isOpen }), [open, close, state.isOpen])

  return (
    <PaletteContext value={value}>
      {children}
      {state.isOpen && <CommandPalette initialQuery={state.query} onClose={close} />}
    </PaletteContext>
  )
}

function useDebounced(value, ms) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function Highlight({ text, query }) {
  if (!query) return text
  const i = text.toLowerCase().indexOf(query.toLowerCase())
  if (i < 0) return text
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-brand-500/20 text-fg">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

function CommandPalette({ initialQuery, onClose }) {
  const navigate = useNavigate()
  const uid = useId()
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const [query, setQuery] = useState(initialQuery)
  const q = useDebounced(query.trim(), 200)
  const [res, setRes] = useState({ status: 'loading', tools: [], error: null })
  const [tick, setTick] = useState(0)
  const [active, setActive] = useState(0)
  const categories = useCategories()

  // Bloquea scroll y restaura el foco al cerrar
  useEffect(() => {
    const prevFocus = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      if (prevFocus instanceof HTMLElement) prevFocus.focus({ preventScroll: true })
    }
  }, [])

  // Búsqueda (o destacadas si no hay texto)
  useEffect(() => {
    const ctrl = new AbortController()
    const signal = ctrl.signal
    setRes((r) => ({ ...r, status: 'loading', error: null }))
    const load = async () => {
      if (q) return asList(await api.get('/tools', { params: { search: q, limit: 20 }, signal }))
      const featured = asList(await api.get('/tools', { params: { featured: true, limit: 6 }, signal }))
      if (featured.length) return featured
      return asList(await api.get('/tools', { params: { limit: 6 }, signal }))
    }
    load()
      .then((tools) => setRes({ status: 'ok', tools, error: null }))
      .catch((error) => {
        if (error?.name !== 'AbortError') setRes({ status: 'error', tools: [], error })
      })
    return () => ctrl.abort()
  }, [q, tick])

  // Construye grupos y lista plana de opciones
  const { groups, items } = useMemo(() => {
    const groups = []
    const cats = asList(categories.data)
    if (q) {
      const byCat = new Map()
      for (const t of res.tools) {
        const key = t.category?.name || 'Otras'
        if (!byCat.has(key)) byCat.set(key, [])
        byCat.get(key).push(t)
      }
      for (const [label, tools] of byCat) {
        groups.push({
          label,
          items: tools.map((t) => ({ id: `t-${t.id ?? t.slug}`, kind: 'tool', label: t.name, sub: t.shortDescription, icon: t.icon, color: t.category?.color, meta: t.category?.name, to: `/herramienta/${t.slug}`, tool: t })),
        })
      }
      const ql = q.toLowerCase()
      const matchCats = cats.filter((c) => c.name?.toLowerCase().includes(ql)).slice(0, 4)
      if (matchCats.length) {
        groups.push({ label: 'Categorías', items: matchCats.map((c) => ({ id: `c-${c.id ?? c.slug}`, kind: 'category', label: c.name, sub: c.description, icon: c.icon, color: c.color, meta: `${c.toolCount ?? 0}`, to: `/categoria/${c.slug}` })) })
      }
      groups.push({ label: 'Acciones', items: [{ id: 'all-results', kind: 'action', label: `Ver todos los resultados para “${q}”`, lucide: LayoutGrid, to: `/herramientas?search=${encodeURIComponent(q)}` }] })
    } else {
      if (res.tools.length) {
        groups.push({ label: 'Destacadas', items: res.tools.map((t) => ({ id: `t-${t.id ?? t.slug}`, kind: 'tool', label: t.name, sub: t.shortDescription, icon: t.icon, color: t.category?.color, meta: t.category?.name, to: `/herramienta/${t.slug}`, tool: t })) })
      }
      if (cats.length) {
        groups.push({ label: 'Categorías', items: cats.slice(0, 6).map((c) => ({ id: `c-${c.id ?? c.slug}`, kind: 'category', label: c.name, sub: c.description, icon: c.icon, color: c.color, meta: `${c.toolCount ?? 0}`, to: `/categoria/${c.slug}` })) })
      }
      groups.push({
        label: 'Navegación',
        items: [
          { id: 'nav-all', kind: 'action', label: 'Todas las herramientas', lucide: LayoutGrid, to: '/herramientas' },
          { id: 'nav-home', kind: 'action', label: 'Inicio', lucide: House, to: '/' },
        ],
      })
    }
    return { groups, items: groups.flatMap((g) => g.items) }
  }, [q, res.tools, categories.data])

  useEffect(() => setActive(0), [q, res.tools])

  // Mantiene visible la opción activa
  useEffect(() => {
    const el = listRef.current?.querySelector('[data-active="true"]')
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (item) => {
    if (!item) return
    onClose()
    // Herramientas de tipo enlace: se abre su URL directamente
    if (item.tool && openExternalTool(item.tool)) return
    navigate(item.to)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (items.length ? (i + 1) % items.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(items[active])
    } else if (e.key === 'Tab') {
      // Trampa de foco: el foco vive en el input; las opciones se recorren con flechas
      e.preventDefault()
      inputRef.current?.focus()
    } else if (e.key === 'Home' && e.ctrlKey) {
      setActive(0)
    } else if (e.key === 'End' && e.ctrlKey) {
      setActive(Math.max(0, items.length - 1))
    }
  }

  const listId = `${uid}-list`
  const optId = (i) => `${uid}-opt-${i}`
  const loading = res.status === 'loading' || (query.trim() !== q)
  let idx = -1

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[10vh] sm:pt-[14vh]" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm motion-safe:animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar herramientas"
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line-strong bg-elevated shadow-2xl shadow-black/40 motion-safe:animate-scale-in"
      >
        {/* Entrada */}
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 shrink-0 text-brand-500" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca una herramienta: ipv6, dns, json, contraseña…"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-subtle focus:outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={items.length ? optId(active) : undefined}
            autoComplete="off"
            spellCheck="false"
          />
          {loading && <Spinner className="size-4" />}
          <button type="button" onClick={onClose} className="kbd cursor-pointer hover:text-fg" aria-label="Cerrar buscador">
            esc
          </button>
        </div>

        {/* Resultados */}
        <div ref={listRef} id={listId} role="listbox" aria-label="Resultados" className="max-h-[min(60vh,28rem)] overflow-y-auto overscroll-contain p-2">
          {res.status === 'error' && (
            <ErrorState compact error={res.error} onRetry={() => setTick((t) => t + 1)} className="m-1 mb-3" />
          )}
          {res.status === 'ok' && q && res.tools.length === 0 && (
            <div className="px-4 py-8 text-center">
              <SearchX className="mx-auto size-8 text-subtle" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium">Sin resultados para “{q}”</p>
              <p className="mt-1 text-xs text-muted">Prueba con otro término o explora por categorías.</p>
            </div>
          )}
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label} className="mb-1">
              <div className="px-3 pb-1.5 pt-3 font-mono text-[0.68rem] tracking-wider text-subtle uppercase">{g.label}</div>
              {g.items.map((item) => {
                idx += 1
                const i = idx
                const isActive = i === active
                const c = safeColor(item.color)
                const Lucide = item.lucide
                return (
                  <div
                    key={item.id}
                    id={optId(i)}
                    role="option"
                    aria-selected={isActive}
                    data-active={isActive}
                    onMouseMove={() => !isActive && setActive(i)}
                    onClick={() => go(item)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                      isActive ? 'bg-surface-2' : 'hover:bg-surface-2/60',
                    )}
                  >
                    {Lucide ? (
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-muted" aria-hidden="true">
                        <Lucide className="size-4" />
                      </span>
                    ) : (
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ color: c, backgroundColor: tint(c, 14) }} aria-hidden="true">
                        <Icon name={item.icon} className="size-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">
                        <Highlight text={item.label} query={item.kind === 'action' ? '' : q} />
                      </span>
                      {item.sub && <span className="block truncate text-xs text-muted">{item.sub}</span>}
                    </span>
                    {item.meta && item.kind === 'tool' && (
                      <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-[0.7rem] text-muted sm:inline-flex">
                        <span className="size-1.5 rounded-full" style={{ backgroundColor: c }} aria-hidden="true" />
                        {item.meta}
                      </span>
                    )}
                    {item.kind === 'category' && <span className="shrink-0 font-mono text-xs text-subtle">{item.meta}</span>}
                    <ArrowRight className={cn('size-4 shrink-0 transition', isActive ? 'text-brand-500' : 'text-transparent')} aria-hidden="true" />
                  </div>
                )
              })}
            </div>
          ))}
          {res.status === 'loading' && !res.tools.length && !q && (
            <div className="space-y-2 p-2" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 px-1 py-1">
                  <div className="size-9 animate-pulse rounded-lg bg-surface-2" />
                  <div className="h-3 flex-1 animate-pulse rounded bg-surface-2" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pie con atajos */}
        <div className="flex items-center justify-between gap-4 border-t border-line bg-surface-2/50 px-4 py-2.5 text-xs text-subtle">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="kbd"><ArrowUp className="size-3" /></span>
              <span className="kbd"><ArrowDown className="size-3" /></span>
              navegar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="kbd"><CornerDownLeft className="size-3" /></span>
              abrir
            </span>
          </div>
          <button type="button" onClick={onClose} className="inline-flex items-center gap-1 hover:text-fg cursor-pointer sm:hidden">
            <X className="size-3.5" aria-hidden="true" /> Cerrar
          </button>
          <span className="hidden font-display font-semibold tracking-tight text-muted sm:inline">
            MAAT<span className="text-brand-500">-TOOLS</span>
          </span>
        </div>
      </div>
    </div>
  )
}
