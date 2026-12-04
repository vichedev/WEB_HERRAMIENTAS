import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { FolderPlus, FolderTree, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import { Input, Textarea } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import ColorPicker, { HEX_RE } from '../components/ColorPicker'
import ConfirmDialog from '../components/ConfirmDialog'
import Field, { ApiErrorBox, errorClass } from '../components/Field'
import IconPicker from '../components/IconPicker'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, TableSkeleton } from '../components/States'
import Switch from '../components/Switch'
import { useToast } from '../components/Toast'
import { apiErrorList } from '../lib/format'
import { SLUG_RE, slugify } from '../lib/slugify'
import { useAdminData } from '../lib/useAdminData'

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name)

export default function CategoriesPage() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const { data, setData, loading, error, reload } = useAdminData(() => api.get('/admin/categories'), [])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | category
  const [deleting, setDeleting] = useState(null)
  const [pending, setPending] = useState({}) // { [id]: true } mientras se guarda un toggle

  // /admin/categorias?nueva=1 abre el formulario de creación
  useEffect(() => {
    if (params.get('nueva')) {
      setEditing('new')
      const p = new URLSearchParams(params)
      p.delete('nueva')
      setParams(p, { replace: true })
    }
  }, [params, setParams])

  const list = useMemo(() => {
    const items = [...(data || [])].sort(byOrder)
    const q = slugify(query)
    if (!q) return items
    return items.filter((c) => slugify(`${c.name} ${c.slug} ${c.description || ''}`).includes(q))
  }, [data, query])

  const toggleActive = async (cat, isActive) => {
    setPending((p) => ({ ...p, [cat.id]: true }))
    setData((d) => d.map((c) => (c.id === cat.id ? { ...c, isActive } : c)))
    try {
      await api.patch(`/admin/categories/${cat.id}`, { isActive })
      toast.success(`"${cat.name}" ${isActive ? 'activada' : 'desactivada'}`)
    } catch (err) {
      setData((d) => d.map((c) => (c.id === cat.id ? { ...c, isActive: !isActive } : c)))
      toast.error(err.message || 'No se pudo actualizar la categoría')
    } finally {
      setPending((p) => {
        const n = { ...p }
        delete n[cat.id]
        return n
      })
    }
  }

  const confirmDelete = async () => {
    const cat = deleting
    try {
      await api.del(`/admin/categories/${cat.id}`)
      setData((d) => d.filter((c) => c.id !== cat.id))
      toast.success(`Categoría "${cat.name}" eliminada`)
      setDeleting(null)
    } catch (err) {
      const msg =
        err.status === 409
          ? err.message || 'No se puede eliminar: la categoría tiene herramientas asociadas.'
          : err.message || 'No se pudo eliminar la categoría'
      toast.error(msg, { title: 'No se pudo eliminar' })
      setDeleting(null)
    }
  }

  const onSaved = (saved, isNew) => {
    setEditing(null)
    toast.success(isNew ? `Categoría "${saved.name}" creada` : `Categoría "${saved.name}" actualizada`)
    reload()
  }

  const total = data?.length ?? 0

  return (
    <div>
      <PageHeader
        title="Categorías"
        description={data ? `${total} categoría${total === 1 ? '' : 's'} · organizan las herramientas del sitio.` : 'Organizan las herramientas del sitio.'}
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" /> Nueva categoría
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar categoría…"
              className="pl-9"
              aria-label="Buscar categoría"
            />
          </div>
          {loading && data && <Spinner className="size-4" />}
        </div>

        {error && !data ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={5} cols={6} />
        ) : !total ? (
          <EmptyState
            icon={FolderTree}
            title="Aún no hay categorías"
            description="Las categorías agrupan las herramientas en el sitio público. Crea la primera."
            action={
              <Button onClick={() => setEditing('new')} size="sm">
                <FolderPlus className="size-4" /> Crear categoría
              </Button>
            }
          />
        ) : !list.length ? (
          <EmptyState icon={Search} title="Sin resultados" description={`Ninguna categoría coincide con "${query}".`} />
        ) : (
          <>
            {/* Tabla (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-2/50 text-xs uppercase tracking-wide text-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Categoría</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Slug</th>
                    <th scope="col" className="px-4 py-3 text-center font-semibold">Herramientas</th>
                    <th scope="col" className="px-4 py-3 text-center font-semibold">Orden</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Activa</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((c) => (
                    <tr key={c.id} className="transition hover:bg-surface-2/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Swatch icon={c.icon} color={c.color} />
                          <div className="min-w-0">
                            <p className="font-medium text-fg">{c.name}</p>
                            {c.description && <p className="max-w-xs truncate text-xs text-muted">{c.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted">{c.slug}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={c.toolCount ? 'brand' : 'neutral'}>{c.toolCount ?? 0}</Badge>
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-muted">{c.order ?? 0}</td>
                      <td className="px-4 py-3">
                        <Switch
                          size="sm"
                          checked={c.isActive}
                          disabled={!!pending[c.id]}
                          onChange={(v) => toggleActive(c, v)}
                          label={c.isActive ? `Desactivar ${c.name}` : `Activar ${c.name}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <RowActions onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} name={c.name} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tarjetas (móvil) */}
            <ul className="divide-y divide-line md:hidden">
              {list.map((c) => (
                <li key={c.id} className="flex items-start gap-3 p-4">
                  <Swatch icon={c.icon} color={c.color} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-fg">{c.name}</p>
                    <p className="font-mono text-xs text-muted">/{c.slug}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <Badge tone={c.toolCount ? 'brand' : 'neutral'}>{c.toolCount ?? 0} herramientas</Badge>
                      <span>Orden {c.order ?? 0}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Switch
                      size="sm"
                      checked={c.isActive}
                      disabled={!!pending[c.id]}
                      onChange={(v) => toggleActive(c, v)}
                      label={c.isActive ? `Desactivar ${c.name}` : `Activar ${c.name}`}
                    />
                    <RowActions onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} name={c.name} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      {editing && (
        <CategoryFormModal
          key={editing === 'new' ? 'new' : editing.id}
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={`¿Eliminar "${deleting?.name}"?`}
        description={
          deleting?.toolCount
            ? `Esta categoría tiene ${deleting.toolCount} herramienta${deleting.toolCount === 1 ? '' : 's'} asociada${deleting.toolCount === 1 ? '' : 's'}. Muévelas a otra categoría antes de eliminarla.`
            : 'Esta acción no se puede deshacer.'
        }
        confirmLabel="Eliminar"
      />
    </div>
  )
}

function Swatch({ icon, color }) {
  const c = color || '#ff7a00'
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-line" style={{ backgroundColor: `${c}1f`, color: c }}>
      <Icon name={icon} className="size-5" />
    </span>
  )
}

function RowActions({ onEdit, onDelete, name }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="sm" className="size-8 px-0" onClick={onEdit} aria-label={`Editar ${name}`} title="Editar">
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="size-8 px-0 hover:bg-accent-red/10 hover:text-accent-red"
        onClick={onDelete}
        aria-label={`Eliminar ${name}`}
        title="Eliminar"
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}

function CategoryFormModal({ category, onClose, onSaved }) {
  const isNew = !category
  const [form, setForm] = useState(() => ({
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    description: category?.description ?? '',
    icon: category?.icon ?? 'folder',
    color: category?.color ?? '#ff7a00',
    order: category?.order ?? 0,
    isActive: category?.isActive ?? true,
  }))
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState({})
  const [apiErrors, setApiErrors] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const effectiveSlug = slugTouched ? form.slug : slugify(form.name)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'El nombre es obligatorio.'
    if (effectiveSlug && !SLUG_RE.test(effectiveSlug)) e.slug = 'Solo minúsculas, números y guiones (sin guiones al inicio/final).'
    if (slugTouched && !effectiveSlug) e.slug = 'El slug no puede estar vacío.'
    if (!HEX_RE.test(form.color)) e.color = 'Introduce un color hexadecimal válido (#rrggbb).'
    if (!Number.isInteger(Number(form.order)) || Number(form.order) < 0) e.order = 'Debe ser un entero mayor o igual que 0.'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSaving(true)
    setApiErrors(null)
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon || 'folder',
      color: form.color.toLowerCase(),
      order: Number(form.order) || 0,
      isActive: form.isActive,
    }
    if (effectiveSlug) body.slug = effectiveSlug
    try {
      const saved = isNew ? await api.post('/admin/categories', body) : await api.patch(`/admin/categories/${category.id}`, body)
      onSaved(saved || { ...category, ...body }, isNew)
    } catch (err) {
      setApiErrors(apiErrorList(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      dismissible={!saving}
      size="lg"
      title={isNew ? 'Nueva categoría' : 'Editar categoría'}
      description={isNew ? 'Define cómo se mostrará en el sitio público.' : category.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="category-form" disabled={saving}>
            {saving && <Spinner className="size-4 border-white/40 border-t-white" />}
            {isNew ? 'Crear categoría' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="space-y-5">
        <ApiErrorBox messages={apiErrors} />

        <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-2/50 p-3">
          <span
            className="grid size-12 shrink-0 place-items-center rounded-xl"
            style={{ backgroundColor: `${HEX_RE.test(form.color) ? form.color : '#ff7a00'}22`, color: HEX_RE.test(form.color) ? form.color : '#ff7a00' }}
          >
            <Icon name={form.icon} className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-fg">{form.name || 'Nombre de la categoría'}</p>
            <p className="truncate font-mono text-xs text-muted">/categoria/{effectiveSlug || '…'}</p>
          </div>
          {!form.isActive && <Badge tone="neutral" className="ml-auto">Inactiva</Badge>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="cat-name" required error={errors.name}>
            <Input id="cat-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Redes" className={errorClass(errors.name)} maxLength={80} />
          </Field>
          <Field
            label="Slug"
            htmlFor="cat-slug"
            error={errors.slug}
            hint={slugTouched ? (isNew ? 'Editado manualmente.' : 'Cambiarlo rompe los enlaces existentes.') : 'Se genera automáticamente a partir del nombre.'}
          >
            <div className="flex gap-2">
              <Input
                id="cat-slug"
                value={effectiveSlug}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))
                }}
                placeholder="redes"
                className={`font-mono ${errorClass(errors.slug)}`}
              />
              {slugTouched && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-10 shrink-0"
                  onClick={() => {
                    setSlugTouched(false)
                    set('slug', '')
                  }}
                  title="Regenerar desde el nombre"
                >
                  Auto
                </Button>
              )}
            </div>
          </Field>
        </div>

        <Field label="Descripción" htmlFor="cat-desc">
          <Textarea
            id="cat-desc"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Herramientas para administrar y diagnosticar redes"
            rows={2}
            className="min-h-16"
          />
        </Field>

        <Field label="Icono" htmlFor="cat-icon">
          <IconPicker id="cat-icon" value={form.icon} onChange={(v) => set('icon', v)} color={HEX_RE.test(form.color) ? form.color : '#ff7a00'} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Color" htmlFor="cat-color" error={errors.color}>
            <ColorPicker id="cat-color" value={form.color} onChange={(v) => set('color', v)} />
          </Field>
          <div className="flex gap-4 sm:flex-col">
            <Field label="Orden" htmlFor="cat-order" error={errors.order} className="w-28">
              <Input id="cat-order" type="number" min={0} step={1} value={form.order} onChange={(e) => set('order', e.target.value)} className={errorClass(errors.order)} />
            </Field>
            <Field label="Activa" htmlFor="cat-active">
              <div className="flex h-10 items-center">
                <Switch id="cat-active" checked={form.isActive} onChange={(v) => set('isActive', v)} label="Categoría activa" />
              </div>
            </Field>
          </div>
        </div>
      </form>
    </Modal>
  )
}
