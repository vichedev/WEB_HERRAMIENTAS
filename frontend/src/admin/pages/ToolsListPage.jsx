import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ExternalLink, Eye, FilterX, Pencil, Plus, Search, Star, Trash2, Wrench } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import { Input, Select } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import ConfirmDialog from '../components/ConfirmDialog'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, TableSkeleton } from '../components/States'
import Switch from '../components/Switch'
import { useToast } from '../components/Toast'
import { formatNumber } from '../lib/format'
import { slugify } from '../lib/slugify'
import { useAdminData } from '../lib/useAdminData'

const STATUS_OPTIONS = [
  ['', 'Todos los estados'],
  ['active', 'Activas'],
  ['inactive', 'Inactivas'],
  ['featured', 'Destacadas'],
]

export default function ToolsListPage() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tools = useAdminData(() => api.get('/admin/tools'), [])
  const cats = useAdminData(() => api.get('/admin/categories'), [])
  const [deleting, setDeleting] = useState(null)
  const [pending, setPending] = useState({})

  const q = params.get('q') || ''
  const cat = params.get('cat') || ''
  const type = params.get('type') || ''
  const status = params.get('status') || ''
  const hasFilters = !!(q || cat || type || status)

  const setFilter = (key, value) => {
    const p = new URLSearchParams(params)
    if (value) p.set(key, value)
    else p.delete(key)
    setParams(p, { replace: true })
  }
  const clearFilters = () => setParams({}, { replace: true })

  const categories = useMemo(() => [...(cats.data || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name)), [cats.data])

  const list = useMemo(() => {
    let items = tools.data || []
    const needle = slugify(q)
    if (needle) items = items.filter((t) => slugify(`${t.name} ${t.slug} ${t.shortDescription || ''} ${(t.tags || []).join(' ')}`).includes(needle))
    if (cat) items = items.filter((t) => String(t.categoryId ?? t.category?.id) === cat)
    if (type) items = items.filter((t) => t.type === type)
    if (status === 'active') items = items.filter((t) => t.isActive)
    if (status === 'inactive') items = items.filter((t) => !t.isActive)
    if (status === 'featured') items = items.filter((t) => t.isFeatured)
    return items
  }, [tools.data, q, cat, type, status])

  const patchTool = async (tool, patch, okMsg) => {
    const key = `${tool.id}:${Object.keys(patch)[0]}`
    setPending((p) => ({ ...p, [key]: true }))
    tools.setData((d) => d.map((t) => (t.id === tool.id ? { ...t, ...patch } : t)))
    try {
      await api.patch(`/admin/tools/${tool.id}`, patch)
      toast.success(okMsg)
    } catch (err) {
      const revert = Object.fromEntries(Object.keys(patch).map((k) => [k, tool[k]]))
      tools.setData((d) => d.map((t) => (t.id === tool.id ? { ...t, ...revert } : t)))
      toast.error(err.message || 'No se pudo actualizar la herramienta')
    } finally {
      setPending((p) => {
        const n = { ...p }
        delete n[key]
        return n
      })
    }
  }

  const toggleFeatured = (t) =>
    patchTool(t, { isFeatured: !t.isFeatured }, t.isFeatured ? `"${t.name}" ya no es destacada` : `"${t.name}" marcada como destacada`)
  const toggleActive = (t, v) => patchTool(t, { isActive: v }, `"${t.name}" ${v ? 'activada' : 'desactivada'}`)

  const confirmDelete = async () => {
    const t = deleting
    try {
      await api.del(`/admin/tools/${t.id}`)
      tools.setData((d) => d.filter((x) => x.id !== t.id))
      toast.success(`Herramienta "${t.name}" eliminada`)
    } catch (err) {
      toast.error(err.message || 'No se pudo eliminar la herramienta')
    }
    setDeleting(null)
  }

  const total = tools.data?.length ?? 0

  return (
    <div>
      <PageHeader
        title="Herramientas"
        description={tools.data ? `${total} herramienta${total === 1 ? '' : 's'} en total.` : 'Gestiona las herramientas del sitio.'}
        actions={
          <Button as={Link} to="/admin/herramientas/nueva">
            <Plus className="size-4" /> Nueva herramienta
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {/* Filtros */}
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setFilter('q', e.target.value)} placeholder="Buscar por nombre, slug o etiqueta…" className="pl-9" aria-label="Buscar herramienta" />
          </div>
          <Select value={cat} onChange={(e) => setFilter('cat', e.target.value)} aria-label="Filtrar por categoría">
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select value={type} onChange={(e) => setFilter('type', e.target.value)} aria-label="Filtrar por tipo">
            <option value="">Todos los tipos</option>
            <option value="internal">Integradas</option>
            <option value="external">Enlaces</option>
          </Select>
          <Select value={status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filtrar por estado">
            {STATUS_OPTIONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="md" onClick={clearFilters} disabled={!hasFilters} className="w-full lg:w-auto">
              <FilterX className="size-4" /> Limpiar
            </Button>
            {tools.loading && tools.data && <Spinner className="size-4" />}
          </div>
        </div>

        {tools.error && !tools.data ? (
          <ErrorState error={tools.error} onRetry={tools.reload} />
        ) : tools.loading && !tools.data ? (
          <TableSkeleton rows={6} cols={7} />
        ) : !total ? (
          <EmptyState
            icon={Wrench}
            title="Aún no hay herramientas"
            description="Añade la primera herramienta interna o un enlace a una herramienta externa."
            action={
              <Button as={Link} to="/admin/herramientas/nueva" size="sm">
                <Plus className="size-4" /> Nueva herramienta
              </Button>
            }
          />
        ) : !list.length ? (
          <EmptyState
            icon={Search}
            title="Sin resultados"
            description="Ninguna herramienta coincide con los filtros aplicados."
            action={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                <FilterX className="size-4" /> Limpiar filtros
              </Button>
            }
          />
        ) : (
          <>
            {hasFilters && (
              <p className="border-b border-line bg-surface-2/40 px-4 py-2 text-xs text-muted">
                Mostrando {list.length} de {total}
              </p>
            )}
            {/* Tabla escritorio */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-2/50 text-xs uppercase tracking-wide text-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Herramienta</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Categoría</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Tipo</th>
                    <th scope="col" className="px-3 py-3 text-center font-semibold">Destacada</th>
                    <th scope="col" className="px-3 py-3 font-semibold">Activa</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Visitas</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((t) => (
                    <tr key={t.id} className={cn('transition hover:bg-surface-2/40', !t.isActive && 'opacity-70')}>
                      <td className="px-4 py-3">
                        <Link to={`/admin/herramientas/${t.id}`} className="group flex items-center gap-3">
                          <ToolIcon tool={t} />
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate font-medium text-fg group-hover:text-brand-500">{t.name}</span>
                              {t.badge && <Badge className="px-2 py-0 text-[10px]">{t.badge}</Badge>}
                            </span>
                            <span className="block truncate font-mono text-xs text-subtle">{t.slug}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <CategoryChip category={t.category} />
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge type={t.type} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <StarToggle tool={t} disabled={!!pending[`${t.id}:isFeatured`]} onToggle={() => toggleFeatured(t)} />
                      </td>
                      <td className="px-3 py-3">
                        <Switch
                          size="sm"
                          checked={t.isActive}
                          disabled={!!pending[`${t.id}:isActive`]}
                          onChange={(v) => toggleActive(t, v)}
                          label={t.isActive ? `Desactivar ${t.name}` : `Activar ${t.name}`}
                        />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted">{formatNumber(t.views)}</td>
                      <td className="px-4 py-3">
                        <ToolActions tool={t} onDelete={() => setDeleting(t)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tarjetas móvil/tablet */}
            <ul className="divide-y divide-line lg:hidden">
              {list.map((t) => (
                <li key={t.id} className={cn('p-4', !t.isActive && 'opacity-75')}>
                  <div className="flex items-start gap-3">
                    <ToolIcon tool={t} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/herramientas/${t.id}`} className="flex items-center gap-2 font-medium text-fg hover:text-brand-500">
                        <span className="truncate">{t.name}</span>
                        {t.badge && <Badge className="px-2 py-0 text-[10px]">{t.badge}</Badge>}
                      </Link>
                      <p className="truncate font-mono text-xs text-subtle">{t.slug}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <CategoryChip category={t.category} />
                        <TypeBadge type={t.type} />
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Eye className="size-3.5" /> {formatNumber(t.views)}
                        </span>
                      </div>
                    </div>
                    <StarToggle tool={t} disabled={!!pending[`${t.id}:isFeatured`]} onToggle={() => toggleFeatured(t)} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 pl-12">
                    <label className="flex items-center gap-2 text-xs text-muted">
                      <Switch
                        size="sm"
                        checked={t.isActive}
                        disabled={!!pending[`${t.id}:isActive`]}
                        onChange={(v) => toggleActive(t, v)}
                        label={t.isActive ? `Desactivar ${t.name}` : `Activar ${t.name}`}
                      />
                      {t.isActive ? 'Activa' : 'Inactiva'}
                    </label>
                    <ToolActions tool={t} onDelete={() => setDeleting(t)} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={`¿Eliminar "${deleting?.name}"?`}
        description="La herramienta desaparecerá del sitio y se perderán sus estadísticas de visitas. Si solo quieres ocultarla, desactívala."
        confirmLabel="Eliminar"
      />
    </div>
  )
}

function ToolIcon({ tool }) {
  const color = tool.category?.color || '#ff7a00'
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-line" style={{ backgroundColor: `${color}1f`, color }}>
      <Icon name={tool.icon} className="size-5" />
    </span>
  )
}

function CategoryChip({ category }) {
  if (!category) return <span className="text-xs text-subtle">Sin categoría</span>
  const color = category.color || '#ff7a00'
  return (
    <span className="inline-flex max-w-40 items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-0.5 text-xs font-medium text-fg">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="truncate">{category.name}</span>
    </span>
  )
}

function TypeBadge({ type }) {
  return type === 'external' ? (
    <Badge tone="neutral">
      <ExternalLink className="size-3" /> Enlace
    </Badge>
  ) : (
    <Badge tone="info">
      <Wrench className="size-3" /> Integrada
    </Badge>
  )
}

function StarToggle({ tool, onToggle, disabled }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={!!tool.isFeatured}
      aria-label={tool.isFeatured ? `Quitar ${tool.name} de destacadas` : `Destacar ${tool.name}`}
      title={tool.isFeatured ? 'Quitar de destacadas' : 'Destacar'}
      className="inline-grid size-8 cursor-pointer place-items-center rounded-lg transition hover:bg-accent-amber/10 disabled:opacity-50"
    >
      <Star className={cn('size-[18px] transition', tool.isFeatured ? 'fill-accent-amber text-accent-amber' : 'text-subtle hover:text-accent-amber')} />
    </button>
  )
}

function ToolActions({ tool, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button as={Link} to={`/admin/herramientas/${tool.id}`} variant="ghost" size="sm" className="size-8 px-0" aria-label={`Editar ${tool.name}`} title="Editar">
        <Pencil className="size-4" />
      </Button>
      <Button
        as="a"
        href={`/herramienta/${tool.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        variant="ghost"
        size="sm"
        className="size-8 px-0"
        aria-label={`Ver ${tool.name} en el sitio (nueva pestaña)`}
        title="Ver en el sitio"
      >
        <ExternalLink className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0 hover:bg-accent-red/10 hover:text-accent-red"
        onClick={onDelete}
        aria-label={`Eliminar ${tool.name}`}
        title="Eliminar"
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}
