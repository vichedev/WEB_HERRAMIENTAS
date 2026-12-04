import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowUpRight, ExternalLink, ImagePlus, Link2, Save, Star, Trash2, Upload, Wrench } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { TOOL_REGISTRY } from '@/tools/registry'
import ConfirmDialog from '../components/ConfirmDialog'
import Field, { ApiErrorBox, errorClass } from '../components/Field'
import IconPicker from '../components/IconPicker'
import PageHeader from '../components/PageHeader'
import { ErrorState, Skeleton } from '../components/States'
import Switch from '../components/Switch'
import TagInput from '../components/TagInput'
import { useToast } from '../components/Toast'
import { apiErrorList } from '../lib/format'
import { SLUG_RE, slugify } from '../lib/slugify'
import { useAdminData } from '../lib/useAdminData'

const SHORT_MAX = 160
const BADGE_SUGGESTIONS = ['Nuevo', 'Popular', 'Beta']
const MAX_UPLOAD = 5 * 1024 * 1024
const ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif'
const CUSTOM_KEY = '__custom__'

function isValidUrl(v) {
  try {
    const u = new URL(v)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

function toForm(tool) {
  return {
    name: tool?.name ?? '',
    slug: tool?.slug ?? '',
    shortDescription: tool?.shortDescription ?? '',
    description: tool?.description ?? '',
    categoryId: tool?.categoryId ?? tool?.category?.id ?? '',
    type: tool?.type ?? 'external',
    componentKey: tool?.componentKey ?? '',
    externalUrl: tool?.externalUrl ?? '',
    icon: tool?.icon ?? 'wrench',
    imageUrl: tool?.imageUrl ?? '',
    tags: tool?.tags ?? [],
    badge: tool?.badge ?? '',
    isFeatured: tool?.isFeatured ?? false,
    isActive: tool?.isActive ?? true,
    order: tool?.order ?? 0,
  }
}

export default function ToolFormPage() {
  const { id } = useParams()
  const isNew = !id
  const tool = useAdminData(() => (isNew ? Promise.resolve(null) : api.get(`/admin/tools/${id}`)), [id])
  const cats = useAdminData(() => api.get('/admin/categories'), [])

  const error = tool.error || cats.error
  // Evita sembrar el formulario con datos de otra herramienta si cambia :id sin desmontar
  const toolReady = isNew || (!!tool.data && String(tool.data.id) === String(id))
  const loading = !toolReady || (cats.loading && !cats.data)

  const header = (
    <PageHeader title={isNew ? 'Nueva herramienta' : 'Editar herramienta'} description={isNew ? 'Añade una herramienta interna o un enlace externo.' : tool.data?.name}>
      <Link to="/admin/herramientas" className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-brand-500">
        <ArrowLeft className="size-4" /> Herramientas
      </Link>
    </PageHeader>
  )

  if (error) {
    return (
      <div>
        {header}
        <Card>
          <ErrorState
            error={error}
            title={error.status === 404 ? 'Herramienta no encontrada' : undefined}
            onRetry={() => {
              if (tool.error) tool.reload()
              if (cats.error) cats.reload()
            }}
          />
        </Card>
      </div>
    )
  }
  if (loading) {
    return (
      <div>
        {header}
        <FormSkeleton />
      </div>
    )
  }
  return <ToolForm key={id || 'new'} initial={isNew ? null : tool.data} categories={cats.data || []} isNew={isNew} />
}

function ToolForm({ initial, categories, isNew }) {
  const navigate = useNavigate()
  const toast = useToast()
  const initialForm = useMemo(() => toForm(initial), [initial])
  const [form, setForm] = useState(initialForm)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState({})
  const [apiErrors, setApiErrors] = useState(null)
  const [saving, setSaving] = useState(false)
  const allowLeave = useRef(false)
  const topRef = useRef(null)

  const registryKeys = useMemo(() => Object.keys(TOOL_REGISTRY), [])
  const [customKey, setCustomKey] = useState(false) // escribir la clave a mano en lugar de elegirla

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const effectiveSlug = slugTouched ? form.slug : slugify(form.name)
  const category = categories.find((c) => String(c.id) === String(form.categoryId))
  const sortedCats = useMemo(() => [...categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name)), [categories])

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initialForm), [form, initialForm])

  // Aviso de cambios sin guardar (navegación interna y cierre de pestaña)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && !allowLeave.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'El nombre es obligatorio.'
    if (slugTouched && !effectiveSlug) e.slug = 'El slug no puede estar vacío.'
    else if (effectiveSlug && !SLUG_RE.test(effectiveSlug)) e.slug = 'Solo minúsculas, números y guiones.'
    if (!form.shortDescription.trim()) e.shortDescription = 'La descripción corta es obligatoria.'
    else if (form.shortDescription.length > SHORT_MAX) e.shortDescription = `Máximo ${SHORT_MAX} caracteres.`
    if (!form.categoryId) e.categoryId = 'Selecciona una categoría.'
    if (form.type === 'internal' && !form.componentKey.trim()) e.componentKey = 'Las herramientas internas necesitan un componente.'
    if (form.type === 'external') {
      if (!form.externalUrl.trim()) e.externalUrl = 'La URL es obligatoria para herramientas externas.'
      else if (!isValidUrl(form.externalUrl.trim())) e.externalUrl = 'Introduce una URL válida (https://…).'
    }
    if (!Number.isInteger(Number(form.order)) || Number(form.order) < 0) e.order = 'Debe ser un entero ≥ 0.'
    setErrors(e)
    return e
  }

  const submit = async (ev) => {
    ev?.preventDefault()
    const e = validate()
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      document.getElementById(`tool-${first}`)?.focus()
      toast.error('Revisa los campos marcados.')
      return
    }
    setSaving(true)
    setApiErrors(null)
    const body = {
      name: form.name.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      categoryId: Number(form.categoryId),
      type: form.type,
      componentKey: form.type === 'internal' ? form.componentKey.trim() : null,
      externalUrl: form.type === 'external' ? form.externalUrl.trim() : null,
      icon: form.icon || 'wrench',
      imageUrl: form.imageUrl.trim() || null,
      tags: form.tags,
      badge: form.badge.trim() || null,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      order: Number(form.order) || 0,
    }
    if (effectiveSlug) body.slug = effectiveSlug
    try {
      const saved = isNew ? await api.post('/admin/tools', body) : await api.patch(`/admin/tools/${initial.id}`, body)
      toast.success(isNew ? `Herramienta "${saved?.name || body.name}" creada` : `Cambios guardados en "${saved?.name || body.name}"`)
      allowLeave.current = true
      navigate('/admin/herramientas')
    } catch (err) {
      setApiErrors(apiErrorList(err))
      toast.error(err.message || 'No se pudo guardar la herramienta')
      setSaving(false)
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Opciones del selector de componente
  const keyInRegistry = registryKeys.includes(form.componentKey)
  const showCustomInput = customKey || (!registryKeys.length && form.type === 'internal')

  return (
    <div ref={topRef} className="scroll-mt-24">
      <PageHeader
        title={isNew ? 'Nueva herramienta' : 'Editar herramienta'}
        description={isNew ? 'Añade una herramienta interna o un enlace externo.' : initial.name}
        actions={
          <>
            {!isNew && (
              <Button as="a" href={`/herramienta/${initial.slug}`} target="_blank" rel="noopener noreferrer" variant="secondary">
                <ExternalLink className="size-4" /> Ver en sitio
              </Button>
            )}
            <Button type="submit" form="tool-form" disabled={saving}>
              {saving ? <Spinner className="size-4 border-white/40 border-t-white" /> : <Save className="size-4" />}
              {isNew ? 'Crear herramienta' : 'Guardar cambios'}
            </Button>
          </>
        }
      >
        <Link to="/admin/herramientas" className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-brand-500">
          <ArrowLeft className="size-4" /> Herramientas
        </Link>
      </PageHeader>

      <form id="tool-form" onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <ApiErrorBox messages={apiErrors} />

          {/* Información */}
          <Section title="Información" description="Nombre y textos que verán los usuarios.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="tool-name" required error={errors.name}>
                <Input id="tool-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Generador IPv6" className={errorClass(errors.name)} maxLength={100} />
              </Field>
              <Field
                label="Slug"
                htmlFor="tool-slug"
                error={errors.slug}
                hint={slugTouched ? (isNew ? 'Editado manualmente.' : 'Cambiarlo rompe los enlaces existentes.') : 'Se genera automáticamente a partir del nombre.'}
              >
                <div className="flex gap-2">
                  <Input
                    id="tool-slug"
                    value={effectiveSlug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))
                    }}
                    placeholder="generador-ipv6"
                    className={cn('font-mono', errorClass(errors.slug))}
                  />
                  {slugTouched && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-10 shrink-0"
                      title="Regenerar desde el nombre"
                      onClick={() => {
                        setSlugTouched(false)
                        set('slug', '')
                      }}
                    >
                      Auto
                    </Button>
                  )}
                </div>
              </Field>
            </div>
            <Field
              label="Descripción corta"
              htmlFor="tool-shortDescription"
              required
              error={errors.shortDescription}
              hint="Aparece en las tarjetas y en los resultados de búsqueda."
              counter={
                <span className={cn('text-xs tabular-nums', form.shortDescription.length > SHORT_MAX ? 'font-semibold text-accent-red' : form.shortDescription.length > SHORT_MAX - 20 ? 'text-accent-amber' : 'text-subtle')}>
                  {form.shortDescription.length}/{SHORT_MAX}
                </span>
              }
            >
              <Textarea
                id="tool-shortDescription"
                value={form.shortDescription}
                onChange={(e) => set('shortDescription', e.target.value)}
                placeholder="Genera direcciones IPv6 aleatorias al instante"
                rows={2}
                className={cn('min-h-16', errorClass(errors.shortDescription))}
              />
            </Field>
            <Field label="Descripción" htmlFor="tool-description" hint="Texto largo opcional (markdown simple) que se muestra en la página de la herramienta.">
              <Textarea id="tool-description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={6} placeholder="Explica qué hace la herramienta, cómo usarla…" />
            </Field>
          </Section>

          {/* Categoría y tipo */}
          <Section title="Categoría y tipo" description="Dónde aparece y cómo se abre la herramienta.">
            <Field label="Categoría" htmlFor="tool-categoryId" required error={errors.categoryId}>
              {sortedCats.length ? (
                <Select id="tool-categoryId" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)} className={errorClass(errors.categoryId)}>
                  <option value="">Selecciona una categoría…</option>
                  {sortedCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.isActive ? '' : ' (inactiva)'}
                    </option>
                  ))}
                </Select>
              ) : (
                <p className="rounded-xl border border-dashed border-line-strong p-3 text-sm text-muted">
                  No hay categorías.{' '}
                  <Link to="/admin/categorias?nueva=1" className="font-medium text-brand-500 hover:underline">
                    Crea una primero
                  </Link>
                  .
                </p>
              )}
            </Field>

            <Field label="Tipo" required>
              <div role="radiogroup" aria-label="Tipo de herramienta" className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2 p-1 sm:inline-grid sm:w-80">
                {[
                  ['external', 'Enlace', ExternalLink],
                  ['internal', 'Integrada', Wrench],
                ].map(([value, label, IconCmp]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.type === value}
                    onClick={() => set('type', value)}
                    className={cn(
                      'flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition',
                      form.type === value ? 'bg-surface text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg',
                    )}
                  >
                    <IconCmp className={cn('size-4', form.type === value && 'text-brand-500')} /> {label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-subtle">
                {form.type === 'internal' ? 'Avanzado: se ejecuta dentro de MAAT-TOOLS con un componente programado en el frontend.' : 'Al hacer clic en la herramienta, el visitante va directamente a esta URL (en una pestaña nueva).'}
              </p>
            </Field>

            {form.type === 'internal' ? (
              <Field
                label="Componente"
                htmlFor="tool-componentKey"
                required
                error={errors.componentKey}
                hint={
                  !registryKeys.length
                    ? 'El registro de herramientas (src/tools/registry.js) está vacío: escribe la clave manualmente.'
                    : form.componentKey && !keyInRegistry
                      ? 'Esta clave no está en src/tools/registry.js: la página mostrará un aviso hasta que se registre.'
                      : 'Clave del componente en src/tools/registry.js.'
                }
              >
                {showCustomInput ? (
                  <div className="flex gap-2">
                    <Input
                      id="tool-componentKey"
                      value={form.componentKey}
                      onChange={(e) => set('componentKey', e.target.value.trim())}
                      placeholder="ipv6-generator"
                      className={cn('font-mono', errorClass(errors.componentKey))}
                    />
                    {registryKeys.length > 0 && (
                      <Button variant="secondary" size="sm" className="h-10 shrink-0" onClick={() => setCustomKey(false)}>
                        Lista
                      </Button>
                    )}
                  </div>
                ) : (
                  <Select
                    id="tool-componentKey"
                    value={form.componentKey}
                    onChange={(e) => {
                      if (e.target.value === CUSTOM_KEY) setCustomKey(true)
                      else set('componentKey', e.target.value)
                    }}
                    className={errorClass(errors.componentKey)}
                  >
                    <option value="">Selecciona un componente…</option>
                    {form.componentKey && !keyInRegistry && <option value={form.componentKey}>{form.componentKey} (no registrada)</option>}
                    {registryKeys.map((k) => (
                      <option key={k} value={k}>
                        {TOOL_REGISTRY[k]?.name || k} ({k})
                      </option>
                    ))}
                    <option value={CUSTOM_KEY}>Otra clave…</option>
                  </Select>
                )}
              </Field>
            ) : (
              <Field label="Enlace de la herramienta (URL)" htmlFor="tool-externalUrl" required error={errors.externalUrl}>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                  <Input
                    id="tool-externalUrl"
                    type="url"
                    inputMode="url"
                    value={form.externalUrl}
                    onChange={(e) => set('externalUrl', e.target.value)}
                    onBlur={() => {
                      const v = form.externalUrl.trim()
                      if (v && !/^[a-z]+:\/\//i.test(v)) set('externalUrl', `https://${v}`)
                    }}
                    placeholder="https://ejemplo.com/herramienta"
                    className={cn('pl-9', errorClass(errors.externalUrl))}
                  />
                </div>
              </Field>
            )}
          </Section>

          {/* Apariencia */}
          <Section title="Apariencia" description="Icono e imagen de la tarjeta.">
            <Field label="Icono" htmlFor="tool-icon">
              <IconPicker id="tool-icon" value={form.icon} onChange={(v) => set('icon', v)} color={category?.color || '#ff7a00'} />
            </Field>
            <Field label="Imagen" hint="PNG, JPG, WEBP, SVG o GIF de hasta 5 MB. Opcional.">
              <ImageField value={form.imageUrl} onChange={(v) => set('imageUrl', v)} />
            </Field>
          </Section>

          {/* Etiquetas */}
          <Section title="Etiquetas" description="Ayudan a encontrar la herramienta en la búsqueda.">
            <Field htmlFor="tool-tags" hint="Pulsa Enter o coma para añadir. Retroceso elimina la última.">
              <TagInput id="tool-tags" value={form.tags} onChange={(v) => set('tags', v)} placeholder="ipv6, red, generador…" />
            </Field>
          </Section>

          {/* Publicación */}
          <Section title="Publicación" description="Visibilidad y posición en el sitio.">
            <Field label="Etiqueta destacada (badge)" htmlFor="tool-badge" hint="Texto corto opcional que aparece sobre la tarjeta.">
              <div className="flex flex-wrap items-center gap-2">
                <Input id="tool-badge" value={form.badge} onChange={(e) => set('badge', e.target.value)} placeholder="Ninguna" maxLength={20} className="max-w-48" />
                {BADGE_SUGGESTIONS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => set('badge', form.badge === b ? '' : b)}
                    aria-pressed={form.badge === b}
                    className={cn(
                      'h-8 cursor-pointer rounded-full border px-3 text-xs font-medium transition',
                      form.badge === b ? 'border-brand-500 bg-brand-500/10 text-brand-500' : 'border-line text-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                id="tool-isActive"
                title="Activa"
                text="Visible en el sitio público."
                checked={form.isActive}
                onChange={(v) => set('isActive', v)}
              />
              <ToggleRow
                id="tool-isFeatured"
                title="Destacada"
                text="Se muestra en la portada."
                checked={form.isFeatured}
                onChange={(v) => set('isFeatured', v)}
              />
            </div>
            <Field label="Orden" htmlFor="tool-order" error={errors.order} hint="Menor número = aparece antes." className="max-w-40">
              <Input id="tool-order" type="number" min={0} step={1} value={form.order} onChange={(e) => set('order', e.target.value)} className={errorClass(errors.order)} />
            </Field>
          </Section>

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:justify-end">
            <Button as={Link} to="/admin/herramientas" variant="secondary">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Spinner className="size-4 border-white/40 border-t-white" /> : <Save className="size-4" />}
              {isNew ? 'Crear herramienta' : 'Guardar cambios'}
            </Button>
          </div>
        </div>

        {/* Vista previa */}
        <aside className="lg:sticky lg:top-24">
          <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-subtle">
            Vista previa
            {dirty && <span className="normal-case tracking-normal text-accent-amber">• Cambios sin guardar</span>}
          </p>
          <PreviewCard form={form} category={category} slug={effectiveSlug} />
        </aside>
      </form>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        title="¿Descartar los cambios?"
        description="Tienes cambios sin guardar en esta herramienta. Si sales ahora se perderán."
        confirmLabel="Descartar y salir"
        cancelLabel="Seguir editando"
      />
    </div>
  )
}

function Section({ title, description, children }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-fg">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </Card>
  )
}

function ToggleRow({ id, title, text, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface-2/40 p-3.5">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium text-fg">{title}</span>
        <span className="block text-xs text-muted">{text}</span>
      </label>
      <Switch id={id} checked={checked} onChange={onChange} label={title} />
    </div>
  )
}

function ImageField({ value, onChange }) {
  const toast = useToast()
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [drag, setDrag] = useState(false)
  const [broken, setBroken] = useState(false)

  useEffect(() => setBroken(false), [value])

  const upload = async (file) => {
    if (!file) return
    if (!ACCEPT.split(',').includes(file.type)) {
      toast.error('Formato no admitido. Usa PNG, JPG, WEBP, SVG o GIF.')
      return
    }
    if (file.size > MAX_UPLOAD) {
      toast.error('La imagen supera el máximo de 5 MB.')
      return
    }
    setUploading(true)
    try {
      const res = await api.upload(file)
      onChange(res.url)
      toast.success('Imagen subida')
    } catch (err) {
      toast.error(err.message || 'No se pudo subir la imagen')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-3">
      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-line bg-surface-2">
          {broken ? (
            <div className="grid aspect-16/7 place-items-center text-sm text-muted">No se pudo cargar la imagen</div>
          ) : (
            <img src={value} alt="Vista previa de la imagen" className="aspect-16/7 w-full object-cover" onError={() => setBroken(true)} />
          )}
          <div className="absolute right-2 top-2 flex gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading} className="bg-elevated/90 backdrop-blur">
              <Upload className="size-4" /> Cambiar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onChange('')} className="bg-elevated/90 text-accent-red backdrop-blur" aria-label="Quitar imagen">
              <Trash2 className="size-4" />
            </Button>
          </div>
          {uploading && (
            <div className="absolute inset-0 grid place-items-center bg-bg/60">
              <Spinner className="size-6" />
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            upload(e.dataTransfer.files?.[0])
          }}
          disabled={uploading}
          className={cn(
            'flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition',
            drag ? 'border-brand-500 bg-brand-500/5' : 'border-line-strong hover:border-brand-500/60 hover:bg-surface-2/50',
          )}
        >
          {uploading ? <Spinner className="size-6" /> : <ImagePlus className="size-7 text-subtle" />}
          <span className="text-sm font-medium text-fg">{uploading ? 'Subiendo…' : 'Arrastra una imagen o haz clic para subirla'}</span>
          <span className="text-xs text-subtle">Recomendado 1200×525 px</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      <div className="relative">
        <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="…o pega una URL: /img/herramientas/ipv6.png" className="pl-9 font-mono text-xs" aria-label="URL de la imagen" />
      </div>
    </div>
  )
}

function PreviewCard({ form, category, slug }) {
  const color = category?.color || '#ff7a00'
  const [imgOk, setImgOk] = useState(true)
  useEffect(() => setImgOk(true), [form.imageUrl])

  return (
    <div className="space-y-3">
      <div className={cn('group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition', !form.isActive && 'opacity-60')}>
        {form.imageUrl && imgOk && (
          <img src={form.imageUrl} alt="" className="aspect-16/7 w-full border-b border-line object-cover" onError={() => setImgOk(false)} />
        )}
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full blur-2xl" style={{ backgroundColor: `${color}26` }} />
        <div className="relative p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-12 place-items-center rounded-xl ring-1 ring-inset ring-line" style={{ backgroundColor: `${color}1f`, color }}>
              <Icon name={form.icon} className="size-6" />
            </span>
            <div className="flex items-center gap-1.5">
              {form.isFeatured && <Star className="size-4 fill-accent-amber text-accent-amber" aria-label="Destacada" />}
              {form.badge.trim() && <Badge>{form.badge.trim()}</Badge>}
            </div>
          </div>
          <h3 className="mt-4 line-clamp-1 text-lg font-semibold text-fg">{form.name.trim() || 'Nombre de la herramienta'}</h3>
          <p className="mt-1 line-clamp-3 text-sm text-muted">{form.shortDescription.trim() || 'La descripción corta aparecerá aquí.'}</p>
          {form.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {form.tags.slice(0, 4).map((t) => (
                <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">
                  #{t}
                </span>
              ))}
              {form.tags.length > 4 && <span className="text-[11px] text-subtle">+{form.tags.length - 4}</span>}
            </div>
          )}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-muted">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="truncate">{category?.name || 'Sin categoría'}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-500">
              {form.type === 'external' ? (
                <>
                  Abrir sitio <ArrowUpRight className="size-3.5" />
                </>
              ) : (
                <>
                  Usar herramienta <ArrowUpRight className="size-3.5" />
                </>
              )}
            </span>
          </div>
        </div>
      </div>
      <dl className="space-y-1.5 rounded-xl border border-line bg-surface-2/40 p-3.5 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-subtle">URL</dt>
          <dd className="truncate font-mono text-muted">/herramienta/{slug || '…'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-subtle">Tipo</dt>
          <dd className="truncate text-muted">{form.type === 'external' ? form.externalUrl || 'Enlace' : form.componentKey || 'Integrada'}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-subtle">Estado</dt>
          <dd className={form.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'}>{form.isActive ? 'Publicada' : 'Oculta'}</dd>
        </div>
      </dl>
    </div>
  )
}

function FormSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" role="status" aria-label="Cargando formulario">
      <div className="space-y-6">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="space-y-4 p-6">
            <Skeleton className="h-5 w-40" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
            <Skeleton className="h-20" />
          </Card>
        ))}
      </div>
      <Skeleton className="hidden h-72 rounded-2xl lg:block" />
    </div>
  )
}
