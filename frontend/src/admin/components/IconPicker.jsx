import { useDeferredValue, useMemo, useState } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import Icon from '@/components/ui/Icon'
import { ICON_NAMES } from '@/components/ui/iconNames'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/cn'

const MAX_RESULTS = 120
const SUGGESTED = [
  'network', 'globe', 'wifi', 'server', 'router', 'shield', 'shield-check', 'lock', 'key-round', 'fingerprint',
  'code', 'braces', 'terminal', 'database', 'hash', 'binary', 'cpu', 'radar', 'map-pin', 'search',
  'wrench', 'settings', 'calculator', 'file-json', 'link', 'scan', 'activity', 'zap', 'cloud', 'folder',
]

/*
  Selector de iconos lucide con búsqueda. Muestra como máximo 120 coincidencias para no
  renderizar ~2500 iconos a la vez. value/onChange en kebab-case.
*/
export default function IconPicker({ value, onChange, color = '#ff7a00', id, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)

  const { list, total } = useMemo(() => {
    const q = deferred.trim().toLowerCase().replace(/\s+/g, '-')
    if (!q) {
      const base = SUGGESTED.filter((n) => ICON_NAMES.includes(n))
      return { list: base, total: ICON_NAMES.length }
    }
    const starts = []
    const contains = []
    for (const n of ICON_NAMES) {
      if (n.startsWith(q)) starts.push(n)
      else if (n.includes(q)) contains.push(n)
    }
    const all = starts.concat(contains)
    return { list: all.slice(0, MAX_RESULTS), total: all.length }
  }, [deferred])

  const valid = value && ICON_NAMES.includes(value)

  return (
    <div className="rounded-xl border border-line bg-surface-2/60">
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 p-2.5 text-left"
      >
        <span
          className="grid size-10 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${color}22`, color }}
        >
          <Icon name={value} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-sm text-fg">{value || 'Sin icono'}</span>
          <span className={cn('block text-xs', valid || !value ? 'text-subtle' : 'text-accent-red')}>
            {valid ? 'Icono seleccionado' : value ? 'Nombre no válido, se usará "wrench"' : 'Elige un icono'}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted">
          {open ? 'Cerrar' : 'Cambiar'}
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
        </span>
      </button>

      {open && (
        <div className="border-t border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              placeholder={`Buscar entre ${ICON_NAMES.length} iconos (en inglés: shield, code…)`}
              className="h-9 bg-surface pl-9 pr-8"
              aria-label="Buscar icono"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-subtle hover:text-fg"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-subtle">
            {!query.trim()
              ? 'Sugerencias. Escribe para buscar en todo el catálogo.'
              : total === 0
                ? 'Sin resultados.'
                : total > MAX_RESULTS
                  ? `Mostrando ${MAX_RESULTS} de ${total} coincidencias. Refina la búsqueda.`
                  : `${total} coincidencia${total === 1 ? '' : 's'}`}
          </p>
          <div
            role="listbox"
            aria-label="Iconos"
            className="mt-2 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5 overflow-y-auto pr-1"
          >
            {list.map((name) => {
              const selected = name === value
              return (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  title={name}
                  aria-label={name}
                  onClick={() => onChange?.(name)}
                  className={cn(
                    'grid aspect-square cursor-pointer place-items-center rounded-lg border transition',
                    selected
                      ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                      : 'border-transparent text-muted hover:border-line-strong hover:bg-surface hover:text-fg',
                  )}
                >
                  <Icon name={name} className="size-5" />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
