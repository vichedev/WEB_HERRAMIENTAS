import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router'
import { ArrowRight, ChevronDown, LayoutGrid, Menu, Moon, Search, Sun, X } from 'lucide-react'
import Logo from '@/components/brand/Logo'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { usePalette } from './CommandPalette'
import { asList, formatNumber, modKey, useCategories } from './helpers'
import { TintedIcon } from './ToolCard'
import { ErrorState } from './States'

const navLinkCls = ({ isActive }) =>
  cn(
    'relative inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors',
    isActive ? 'text-fg' : 'text-muted hover:text-fg hover:bg-surface-2/70',
  )

const ActiveDot = ({ isActive }) =>
  isActive ? <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-brand-500" aria-hidden="true" /> : null

function ThemeToggle({ theme, toggle, className }) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn('grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg cursor-pointer', className)}
      aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
    >
      {dark ? <Sun className="size-[1.1rem]" aria-hidden="true" /> : <Moon className="size-[1.1rem]" aria-hidden="true" />}
    </button>
  )
}

function CategoriesMenu({ cats, onNavigate }) {
  const list = asList(cats.data)
  const total = list.reduce((n, c) => n + (Number(c.toolCount) || 0), 0)
  return (
    <div className="grid gap-2 p-2 md:grid-cols-[1fr_15rem]">
      <div>
        <p className="px-3 pb-2 pt-2 font-mono text-[0.68rem] tracking-wider text-subtle uppercase">Categorías</p>
        {cats.loading && !list.length && (
          <div className="grid grid-cols-2 gap-1 p-1" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />)}
          </div>
        )}
        {cats.error && <ErrorState compact error={cats.error} onRetry={cats.reload} className="m-1" />}
        {!cats.loading && !cats.error && !list.length && <p className="px-3 py-4 text-sm text-muted">Aún no hay categorías.</p>}
        <ul className="grid gap-1 sm:grid-cols-2">
          {list.map((c) => (
            <li key={c.id ?? c.slug}>
              <Link
                to={`/categoria/${c.slug}`}
                onClick={onNavigate}
                className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
              >
                <TintedIcon name={c.icon} color={c.color} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-fg">{c.name}</span>
                    <span className="font-mono text-[0.7rem] text-subtle">{c.toolCount ?? 0}</span>
                  </span>
                  {c.description && <span className="block truncate text-xs text-muted">{c.description}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link
        to="/herramientas"
        onClick={onNavigate}
        className="group relative hidden flex-col justify-end overflow-hidden rounded-xl border border-line bg-surface-2 p-4 md:flex"
      >
        <div className="bg-grid mask-fade-radial absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
        <LayoutGrid className="relative mb-auto size-6 text-brand-500" aria-hidden="true" />
        <p className="relative mt-10 font-display text-3xl font-bold">{formatNumber(total)}</p>
        <p className="relative text-sm text-muted">herramientas disponibles</p>
        <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-500">
          Ver todas <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  )
}

function MobileDrawer({ open, onClose, theme, toggle, cats, onSearch }) {
  const closeRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      if (prevFocus instanceof HTMLElement) prevFocus.focus({ preventScroll: true })
    }
  }, [open, onClose])

  if (!open) return null
  const list = asList(cats.data)
  const linkCls = ({ isActive }) =>
    cn('flex h-11 items-center rounded-xl px-3 text-base font-medium', isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg')

  // Portal: el header usa backdrop-filter, que rompería el position:fixed del cajón
  return createPortal(
    <div className="fixed inset-0 z-[90] lg:hidden" role="dialog" aria-modal="true" aria-label="Menú de navegación">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm motion-safe:animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col border-l border-line bg-bg shadow-2xl motion-safe:animate-slide-in-right">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link to="/" onClick={onClose} aria-label="MAAT-TOOLS, inicio"><Logo /></Link>
          <button ref={closeRef} type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg cursor-pointer" aria-label="Cerrar menú">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <button
            type="button"
            onClick={() => { onClose(); onSearch() }}
            className="flex h-11 w-full items-center gap-3 rounded-xl border border-line bg-surface-2 px-3 text-sm text-subtle cursor-pointer"
          >
            <Search className="size-4" aria-hidden="true" /> Buscar herramientas…
          </button>
          <nav className="mt-4 space-y-1" aria-label="Principal (móvil)">
            <NavLink to="/" end className={linkCls} onClick={onClose}>Inicio</NavLink>
            <NavLink to="/herramientas" className={linkCls} onClick={onClose}>Herramientas</NavLink>
          </nav>
          <p className="mt-6 px-3 pb-2 font-mono text-[0.68rem] tracking-wider text-subtle uppercase">Categorías</p>
          {cats.error && <ErrorState compact error={cats.error} onRetry={cats.reload} />}
          <ul className="space-y-1">
            {list.map((c) => (
              <li key={c.id ?? c.slug}>
                <NavLink to={`/categoria/${c.slug}`} onClick={onClose} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl p-2 text-sm', isActive ? 'bg-surface-2' : 'hover:bg-surface-2')}>
                  <TintedIcon name={c.icon} color={c.color} size="sm" />
                  <span className="flex-1 font-medium">{c.name}</span>
                  <span className="font-mono text-xs text-subtle">{c.toolCount ?? 0}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
          <span>Tema {theme === 'dark' ? 'oscuro' : 'claro'}</span>
          <ThemeToggle theme={theme} toggle={toggle} />
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const { open: openPalette } = usePalette()
  const cats = useCategories()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef(null)
  const menuBtnRef = useRef(null)
  const hoverTimer = useRef(null)
  const menuId = useId()
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  // Cierra menús al navegar
  useEffect(() => {
    setMenuOpen(false)
    setDrawerOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0d12' : '#f7f7f8')
  }, [theme])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Clic fuera / Escape para el mega-menú
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => !menuRef.current?.contains(e.target) && setMenuOpen(false)
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  const hoverOpen = (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(hoverTimer.current)
    setMenuOpen(true)
  }
  const hoverClose = (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setMenuOpen(false), 180)
  }

  const catActive = location.pathname.startsWith('/categoria/')

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-colors duration-300',
        scrolled ? 'border-line bg-bg/75 backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-bg/40 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0 rounded-lg" aria-label="MAAT-TOOLS, ir al inicio">
          <Logo />
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Principal">
          <NavLink to="/" end className={navLinkCls}>
            {({ isActive }) => <>Inicio<ActiveDot isActive={isActive} /></>}
          </NavLink>
          <NavLink to="/herramientas" className={navLinkCls}>
            {({ isActive }) => <>Herramientas<ActiveDot isActive={isActive} /></>}
          </NavLink>
          <div ref={menuRef} className="relative" onPointerEnter={hoverOpen} onPointerLeave={hoverClose}>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              className={cn(navLinkCls({ isActive: catActive || menuOpen }), 'gap-1 cursor-pointer')}
            >
              Categorías
              <ChevronDown className={cn('size-4 transition-transform duration-200', menuOpen && 'rotate-180')} aria-hidden="true" />
              <ActiveDot isActive={catActive} />
            </button>
            {menuOpen && (
              <div id={menuId} className="absolute left-1/2 top-full w-[min(46rem,90vw)] -translate-x-1/2 pt-3">
                <div className="rounded-2xl border border-line-strong bg-elevated shadow-2xl shadow-black/20 motion-safe:animate-scale-in">
                  <CategoriesMenu cats={cats} onNavigate={() => setMenuOpen(false)} />
                </div>
              </div>
            )}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openPalette()}
            className="group hidden h-9 w-60 items-center gap-2.5 rounded-xl border border-line bg-surface-2/70 pl-3 pr-1.5 text-sm text-subtle transition hover:border-line-strong hover:text-muted md:flex cursor-pointer"
            aria-label="Buscar herramientas"
            aria-keyshortcuts="Control+K Meta+K /"
          >
            <Search className="size-4" aria-hidden="true" />
            <span className="flex-1 text-left">Buscar…</span>
            <span className="flex gap-1" aria-hidden="true">
              <kbd className="kbd">{modKey}</kbd>
              <kbd className="kbd">K</kbd>
            </span>
          </button>
          <button
            type="button"
            onClick={() => openPalette()}
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg md:hidden cursor-pointer"
            aria-label="Buscar herramientas"
          >
            <Search className="size-[1.1rem]" aria-hidden="true" />
          </button>
          <ThemeToggle theme={theme} toggle={toggle} />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg lg:hidden cursor-pointer"
            aria-label="Abrir menú"
            aria-expanded={drawerOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        theme={theme}
        toggle={toggle}
        cats={cats}
        onSearch={() => openPalette()}
      />
    </header>
  )
}
