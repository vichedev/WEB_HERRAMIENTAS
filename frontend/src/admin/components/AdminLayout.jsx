import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  ChevronsLeft,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserRound,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import Logo, { LogoMark } from '@/components/brand/Logo'
import Badge from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { useTheme } from '@/lib/theme'
import { useAuth } from '../context/AuthContext'
import { initials, ROLE_LABELS } from '../lib/format'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/herramientas', label: 'Herramientas', icon: Wrench },
  { to: '/admin/categorias', label: 'Categorías', icon: FolderTree },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users, role: 'admin' },
]

function pageTitle(pathname) {
  const p = pathname.replace(/\/+$/, '')
  if (p === '/admin') return 'Dashboard'
  if (p === '/admin/herramientas/nueva') return 'Nueva herramienta'
  if (/^\/admin\/herramientas\/[^/]+$/.test(p)) return 'Editar herramienta'
  if (p.startsWith('/admin/herramientas')) return 'Herramientas'
  if (p.startsWith('/admin/categorias')) return 'Categorías'
  if (p.startsWith('/admin/usuarios')) return 'Usuarios'
  if (p.startsWith('/admin/perfil')) return 'Mi perfil'
  return 'Panel'
}

const COLLAPSE_KEY = 'maat_admin_sidebar'

export default function AdminLayout() {
  const { user, isAdmin } = useAuth()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
  }, [collapsed])

  // Cerrar el cajón al navegar
  useEffect(() => {
    setDrawer(false)
  }, [location.pathname])

  useEffect(() => {
    if (!drawer) return
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawer])

  const title = pageTitle(location.pathname)
  useEffect(() => {
    document.title = `${title} · Admin MAAT-TOOLS`
  }, [title])

  const items = NAV.filter((n) => !n.role || (n.role === 'admin' && isAdmin))

  return (
    <div className="min-h-dvh bg-bg text-fg">
      {/* Sidebar escritorio */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <SidebarContent items={items} collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>

      {/* Cajón móvil */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', drawer ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          className={cn('absolute inset-0 bg-black/50 transition-opacity', drawer ? 'opacity-100' : 'opacity-0')}
          onClick={() => setDrawer(false)}
          aria-hidden="true"
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl transition-transform duration-200',
            drawer ? 'translate-x-0' : '-translate-x-full',
          )}
          aria-label="Navegación del panel"
          aria-hidden={!drawer}
          inert={!drawer}
        >
          <button
            type="button"
            onClick={() => setDrawer(false)}
            aria-label="Cerrar menú"
            className="absolute right-3 top-4 grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-5" />
          </button>
          <SidebarContent items={items} collapsed={false} />
        </aside>
      </div>

      <div className={cn('flex min-h-dvh flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[76px]' : 'lg:pl-64')}>
        <Topbar title={title} user={user} onMenu={() => setDrawer(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ items, collapsed, onToggle }) {
  return (
    <>
      <div className={cn('flex h-16 shrink-0 items-center gap-2 border-b border-line', collapsed ? 'justify-center px-2' : 'px-5')}>
        <Link to="/admin" className="flex min-w-0 items-center gap-2" aria-label="MAAT-TOOLS Admin">
          {collapsed ? <LogoMark className="size-8" /> : <Logo className="[&_svg]:size-8" />}
        </Link>
        {!collapsed && (
          <span className="rounded-md bg-brand-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-500">
            Admin
          </span>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Principal">
        {!collapsed && <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Gestión</p>}
        {items.map(({ to, label, icon: IconCmp, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                'group relative flex h-10 items-center gap-3 rounded-xl text-sm font-medium transition',
                collapsed ? 'justify-center px-0' : 'px-3',
                isActive ? 'bg-brand-500/12 text-brand-500' : 'text-muted hover:bg-surface-2 hover:text-fg',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-brand-500" aria-hidden="true" />}
                <IconCmp className="size-[18px] shrink-0" aria-hidden="true" />
                {collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        <div className="!my-3 border-t border-line" />

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          title={collapsed ? 'Ver sitio' : undefined}
          className={cn(
            'flex h-10 items-center gap-3 rounded-xl text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-fg',
            collapsed ? 'justify-center' : 'px-3',
          )}
        >
          <ExternalLink className="size-[18px] shrink-0" aria-hidden="true" />
          {collapsed ? <span className="sr-only">Ver sitio (nueva pestaña)</span> : <span>Ver sitio</span>}
        </a>
      </nav>

      {onToggle && (
        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            title={collapsed ? 'Expandir' : 'Contraer'}
            className={cn(
              'flex h-9 w-full cursor-pointer items-center gap-3 rounded-xl text-sm text-subtle transition hover:bg-surface-2 hover:text-fg',
              collapsed ? 'justify-center' : 'px-3',
            )}
          >
            <ChevronsLeft className={cn('size-[18px] transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && <span>Contraer</span>}
          </button>
        </div>
      )}
    </>
  )
}

function Topbar({ title, user, onMenu }) {
  const { theme, toggle } = useTheme()
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Abrir menú"
        className="grid size-10 cursor-pointer place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg lg:hidden"
      >
        <Menu className="size-5" />
      </button>
      <p className="min-w-0 flex-1 truncate font-display text-base font-semibold text-fg sm:text-lg">{title}</p>
      <button
        type="button"
        onClick={toggle}
        aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
        className="grid size-10 cursor-pointer place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-fg"
      >
        {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </button>
      <UserMenu user={user} />
    </header>
  )
}

function UserMenu({ user }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const doLogout = () => {
    setOpen(false)
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex cursor-pointer items-center gap-2.5 rounded-xl p-1 pr-1 transition hover:bg-surface-2 sm:pr-3"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-xs font-bold text-white">
          {initials(user?.name)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-40 truncate text-sm font-medium leading-tight text-fg">{user?.name}</span>
          <span className="block text-[11px] leading-tight text-subtle">{ROLE_LABELS[user?.role] || user?.role}</span>
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 animate-fade-up overflow-hidden rounded-xl border border-line bg-elevated shadow-xl shadow-black/15"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-fg">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <Badge tone={user?.role === 'admin' ? 'brand' : 'info'} className="mt-2">
              {ROLE_LABELS[user?.role] || user?.role}
            </Badge>
          </div>
          <div className="p-1.5">
            <Link
              to="/admin/perfil"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-fg transition hover:bg-surface-2"
            >
              <UserRound className="size-4 text-muted" /> Mi perfil
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={doLogout}
              className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm text-accent-red transition hover:bg-accent-red/10"
            >
              <LogOut className="size-4" /> Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
