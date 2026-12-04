import { useState } from 'react'
import { Eye, EyeOff, Pencil, Trash2, UserPlus, Users } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { Input, Select } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import ConfirmDialog from '../components/ConfirmDialog'
import Field, { ApiErrorBox, errorClass } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, TableSkeleton } from '../components/States'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { apiErrorList, formatDate, initials, ROLE_LABELS } from '../lib/format'
import { useAdminData } from '../lib/useAdminData'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function UsersPage() {
  const toast = useToast()
  const { user: me, setUser } = useAuth()
  const { data, setData, loading, error, reload } = useAdminData(() => api.get('/admin/users'), [])
  const [editing, setEditing] = useState(null) // null | 'new' | user
  const [deleting, setDeleting] = useState(null)

  const users = data || []

  const onSaved = (saved, isNew) => {
    setEditing(null)
    toast.success(isNew ? `Usuario "${saved.name}" creado` : `Usuario "${saved.name}" actualizado`)
    if (saved?.id === me?.id) setUser((u) => ({ ...u, ...saved }))
    reload()
  }

  const confirmDelete = async () => {
    const u = deleting
    try {
      await api.del(`/admin/users/${u.id}`)
      setData((d) => d.filter((x) => x.id !== u.id))
      toast.success(`Usuario "${u.name}" eliminado`)
    } catch (err) {
      toast.error(err.message || 'No se pudo eliminar el usuario')
    }
    setDeleting(null)
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description="Personas con acceso al panel. Los editores gestionan categorías y herramientas; los administradores, también usuarios."
        actions={
          <Button onClick={() => setEditing('new')}>
            <UserPlus className="size-4" /> Nuevo usuario
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {error && !data ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !data ? (
          <TableSkeleton rows={4} cols={4} />
        ) : !users.length ? (
          <EmptyState
            icon={Users}
            title="No hay usuarios"
            action={
              <Button size="sm" onClick={() => setEditing('new')}>
                <UserPlus className="size-4" /> Nuevo usuario
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {users.map((u) => {
              const isMe = u.id === me?.id
              return (
                <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 transition hover:bg-surface-2/40 sm:flex-nowrap">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-sm font-bold text-white">
                    {initials(u.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium text-fg">
                      <span className="truncate">{u.name}</span>
                      {isMe && <Badge tone="neutral">Tú</Badge>}
                    </p>
                    <p className="truncate text-sm text-muted">{u.email}</p>
                  </div>
                  <Badge tone={u.role === 'admin' ? 'brand' : 'info'}>{ROLE_LABELS[u.role] || u.role}</Badge>
                  <span className="hidden w-28 text-right text-xs text-subtle md:block" title="Fecha de alta">
                    {formatDate(u.createdAt)}
                  </span>
                  <div className="ml-auto flex items-center gap-1 sm:ml-0">
                    <Button variant="ghost" size="sm" className="size-8 px-0" onClick={() => setEditing(u)} aria-label={`Editar ${u.name}`} title="Editar">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 px-0 hover:bg-accent-red/10 hover:text-accent-red"
                      onClick={() => setDeleting(u)}
                      disabled={isMe}
                      aria-label={isMe ? 'No puedes eliminar tu propio usuario' : `Eliminar ${u.name}`}
                      title={isMe ? 'No puedes eliminar tu propio usuario' : 'Eliminar'}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {editing && (
        <UserFormModal
          key={editing === 'new' ? 'new' : editing.id}
          user={editing === 'new' ? null : editing}
          isMe={editing !== 'new' && editing.id === me?.id}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={`¿Eliminar a "${deleting?.name}"?`}
        description="Perderá el acceso al panel de inmediato. Esta acción no se puede deshacer."
        confirmLabel="Eliminar usuario"
      />
    </div>
  )
}

function UserFormModal({ user, isMe, onClose, onSaved }) {
  const isNew = !user
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'editor',
    password: '',
  })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [apiErrors, setApiErrors] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'El nombre es obligatorio.'
    if (!form.email.trim()) e.email = 'El email es obligatorio.'
    else if (!EMAIL_RE.test(form.email.trim())) e.email = 'Introduce un email válido.'
    if (isNew && !form.password) e.password = 'La contraseña es obligatoria.'
    else if (form.password && form.password.length < 8) e.password = 'Mínimo 8 caracteres.'
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    setSaving(true)
    setApiErrors(null)
    const body = { name: form.name.trim(), email: form.email.trim().toLowerCase(), role: form.role }
    if (form.password) body.password = form.password
    try {
      const saved = isNew ? await api.post('/admin/users', body) : await api.patch(`/admin/users/${user.id}`, body)
      onSaved(saved || { ...user, ...body }, isNew)
    } catch (err) {
      setApiErrors(apiErrorList(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!saving}
      title={isNew ? 'Nuevo usuario' : 'Editar usuario'}
      description={isNew ? 'Tendrá acceso al panel con el rol que elijas.' : user.email}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" disabled={saving}>
            {saving && <Spinner className="size-4 border-white/40 border-t-white" />}
            {isNew ? 'Crear usuario' : 'Guardar cambios'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="space-y-4">
        <ApiErrorBox messages={apiErrors} />
        <Field label="Nombre" htmlFor="user-name" required error={errors.name}>
          <Input id="user-name" value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" className={errorClass(errors.name)} />
        </Field>
        <Field label="Email" htmlFor="user-email" required error={errors.email}>
          <Input id="user-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="off" className={errorClass(errors.email)} />
        </Field>
        <Field
          label="Rol"
          htmlFor="user-role"
          hint={isMe ? 'No puedes cambiar tu propio rol.' : form.role === 'admin' ? 'Acceso total, incluida la gestión de usuarios.' : 'Gestiona categorías y herramientas, sin acceso a usuarios.'}
        >
          <Select id="user-role" value={form.role} onChange={(e) => set('role', e.target.value)} disabled={isMe}>
            <option value="editor">{ROLE_LABELS.editor}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </Select>
        </Field>
        <Field
          label={isNew ? 'Contraseña' : 'Nueva contraseña'}
          htmlFor="user-password"
          required={isNew}
          error={errors.password}
          hint={isNew ? 'Mínimo 8 caracteres.' : 'Déjala vacía para mantener la actual. Mínimo 8 caracteres.'}
        >
          <div className="relative">
            <Input
              id="user-password"
              type={show ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              autoComplete="new-password"
              className={`pr-11 ${errorClass(errors.password)}`}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-subtle transition hover:bg-surface hover:text-fg"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
      </form>
    </Modal>
  )
}
