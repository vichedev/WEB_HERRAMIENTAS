import { Link, useNavigate } from 'react-router'
import { Check, LogOut, Minus, Users } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { formatDate, initials, ROLE_LABELS } from '../lib/format'

const PERMISSIONS = [
  ['Ver el dashboard y estadísticas', true, true],
  ['Gestionar categorías', true, true],
  ['Gestionar herramientas e imágenes', true, true],
  ['Gestionar usuarios', true, false],
]

export default function ProfilePage() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()

  const doLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Mi perfil" description="Datos de tu cuenta en el panel." />

      <Card className="relative overflow-hidden">
        <div aria-hidden="true" className="h-24 bg-gradient-to-r from-brand-500/25 via-accent-amber/15 to-accent-blue/15" />
        <div className="px-6 pb-6">
          <span className="-mt-10 grid size-20 place-items-center rounded-2xl border-4 border-surface bg-gradient-to-br from-brand-400 to-brand-600 text-2xl font-bold text-white">
            {initials(user?.name)}
          </span>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold text-fg">{user?.name}</h2>
            <Badge tone={user?.role === 'admin' ? 'brand' : 'info'}>{ROLE_LABELS[user?.role] || user?.role}</Badge>
          </div>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-subtle">Email</dt>
              <dd className="font-medium text-fg">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-subtle">Miembro desde</dt>
              <dd className="font-medium text-fg">{formatDate(user?.createdAt)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            {isAdmin && (
              <Button as={Link} to="/admin/usuarios" variant="secondary">
                <Users className="size-4" /> Gestionar usuarios
              </Button>
            )}
            <Button variant="ghost" onClick={doLogout} className="text-accent-red hover:bg-accent-red/10 hover:text-accent-red">
              <LogOut className="size-4" /> Cerrar sesión
            </Button>
          </div>
          {!isAdmin && <p className="mt-4 text-xs text-subtle">Para cambiar tus datos o tu contraseña, pídeselo a un administrador.</p>}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <table className="w-full text-sm">
          <caption className="border-b border-line px-5 py-4 text-left font-display text-base font-semibold text-fg">Permisos por rol</caption>
          <thead className="bg-surface-2/50 text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th scope="col" className="px-5 py-2.5 text-left font-semibold">Acción</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Admin</th>
              <th scope="col" className="px-5 py-2.5 font-semibold">Editor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {PERMISSIONS.map(([label, admin, editor]) => (
              <tr key={label}>
                <td className="px-5 py-3 text-fg">{label}</td>
                {[admin, editor].map((ok, i) => (
                  <td key={i} className="px-5 py-3 text-center">
                    {ok ? (
                      <Check className="mx-auto size-4 text-emerald-500" aria-label="Sí" />
                    ) : (
                      <Minus className="mx-auto size-4 text-subtle" aria-label="No" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
