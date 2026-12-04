import { Link } from 'react-router'
import { ArrowRight, BarChart3, Clock, Eye, FolderPlus, FolderTree, Plus, Star, TrendingUp, Wrench } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../components/States'
import { useAuth } from '../context/AuthContext'
import { formatNumber, timeAgo } from '../lib/format'
import { useAdminData } from '../lib/useAdminData'

function greeting() {
  const h = new Date().getHours()
  if (h < 13) return 'Buenos días'
  if (h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useAdminData(() => api.get('/admin/stats'), [])
  const firstName = user?.name?.split(' ')[0] || ''

  return (
    <div>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description="Resumen de la actividad de MAAT-TOOLS."
        actions={
          <>
            <Button as={Link} to="/admin/categorias?nueva=1" variant="secondary">
              <FolderPlus className="size-4" /> Nueva categoría
            </Button>
            <Button as={Link} to="/admin/herramientas/nueva">
              <Plus className="size-4" /> Nueva herramienta
            </Button>
          </>
        }
      />

      {error && !data ? (
        <Card>
          <ErrorState error={error} onRetry={reload} />
        </Card>
      ) : loading && !data ? (
        <DashboardSkeleton />
      ) : (
        <DashboardContent stats={data} />
      )}
    </div>
  )
}

function DashboardContent({ stats }) {
  const s = stats || {}
  const total = s.totalTools ?? 0
  const active = s.activeTools ?? 0

  const kpis = [
    {
      label: 'Herramientas',
      value: total,
      icon: Wrench,
      tint: 'text-brand-500 bg-brand-500/12',
      sub: (
        <>
          <span className="font-medium text-fg">{formatNumber(active)}</span> activas · {formatNumber(Math.max(0, total - active))} inactivas
        </>
      ),
      meter: total ? active / total : 0,
    },
    {
      label: 'Destacadas',
      value: s.featuredTools ?? 0,
      icon: Star,
      tint: 'text-accent-amber bg-accent-amber/12',
      sub: 'Visibles en la portada',
    },
    {
      label: 'Categorías',
      value: s.totalCategories ?? 0,
      icon: FolderTree,
      tint: 'text-accent-blue bg-accent-blue/12',
      sub: 'Agrupan las herramientas',
    },
    {
      label: 'Visitas totales',
      value: s.totalViews ?? 0,
      icon: Eye,
      tint: 'text-accent-cyan bg-accent-cyan/12',
      sub: 'Suma de vistas de todas las herramientas',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-muted">{k.label}</p>
              <span className={cn('grid size-9 place-items-center rounded-xl', k.tint)}>
                <k.icon className="size-[18px]" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-fg">{formatNumber(k.value)}</p>
            <p className="mt-1 text-xs text-muted">{k.sub}</p>
            {k.meter !== undefined && (
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2"
                role="img"
                aria-label={`${Math.round(k.meter * 100)}% de herramientas activas`}
              >
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${k.meter * 100}%` }} />
              </div>
            )}
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <SectionTitle icon={BarChart3} title="Herramientas por categoría" />
          <CategoryBars rows={s.toolsByCategory || []} />
        </Card>
        <Card className="p-5 lg:col-span-2">
          <SectionTitle icon={TrendingUp} title="Más visitadas" />
          <TopTools rows={s.topTools || []} />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <SectionTitle
            icon={Clock}
            title="Recientes"
            action={
              <Link to="/admin/herramientas" className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:underline">
                Ver todas <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <RecentTools rows={s.recentTools || []} />
        </Card>
        <Card className="relative overflow-hidden p-5 lg:col-span-2">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-500/15 blur-3xl" />
          <SectionTitle icon={Plus} title="Acciones rápidas" />
          <div className="relative grid gap-3">
            <QuickAction
              to="/admin/herramientas/nueva"
              icon={Wrench}
              title="Nueva herramienta"
              text="Añade una herramienta interna o un enlace externo."
            />
            <QuickAction
              to="/admin/categorias?nueva=1"
              icon={FolderPlus}
              title="Nueva categoría"
              text="Crea una categoría con su icono y color."
            />
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-center text-sm text-muted transition hover:text-brand-500"
            >
              Abrir el sitio público ↗
            </a>
          </div>
        </Card>
      </div>
    </div>
  )
}

function SectionTitle({ icon: IconCmp, title, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
        <IconCmp className="size-4 text-subtle" aria-hidden="true" />
        {title}
      </h2>
      {action}
    </div>
  )
}

// Barras horizontales (una serie, magnitud). La barra lleva el color de la categoría; el texto usa tokens de texto.
function CategoryBars({ rows }) {
  if (!rows.length) {
    return <EmptyState icon={FolderTree} title="Sin categorías" description="Crea una categoría para empezar a organizar herramientas." className="py-8" />
  }
  const sorted = [...rows].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const max = Math.max(1, ...sorted.map((r) => r.count))
  const sum = sorted.reduce((acc, r) => acc + r.count, 0)

  return (
    <>
      <ul className="space-y-2" aria-hidden="true">
        {sorted.map((r) => {
          const pct = (r.count / max) * 100
          const share = sum ? Math.round((r.count / sum) * 100) : 0
          return (
            <li key={r.id} className="group relative grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 rounded-lg px-1 py-1 transition hover:bg-surface-2/70">
              <span className="flex min-w-0 items-center gap-2 text-sm text-fg">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: r.color || '#ff7a00' }} />
                <span className="truncate">{r.name}</span>
              </span>
              <span className="relative h-3 rounded-r bg-surface-2/60">
                <span
                  className="absolute inset-y-0 left-0 rounded-r transition-[width] duration-500"
                  style={{ width: r.count ? `max(${pct}%, 4px)` : 0, backgroundColor: r.color || '#ff7a00' }}
                />
              </span>
              <span className="text-right text-sm font-semibold tabular-nums text-fg">{r.count}</span>
              <span className="pointer-events-none absolute -top-8 left-40 z-10 hidden whitespace-nowrap rounded-lg border border-line bg-elevated px-2.5 py-1 text-xs text-fg shadow-lg group-hover:block">
                <b>{r.name}</b>: {r.count} herramienta{r.count === 1 ? '' : 's'} ({share}%)
              </span>
            </li>
          )
        })}
      </ul>
      <table className="sr-only">
        <caption>Número de herramientas por categoría</caption>
        <thead>
          <tr>
            <th scope="col">Categoría</th>
            <th scope="col">Herramientas</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.name}</th>
              <td>{r.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function TopTools({ rows }) {
  if (!rows.length) {
    return <EmptyState icon={Eye} title="Aún no hay visitas" description="Cuando alguien use las herramientas verás aquí las más populares." className="py-8" />
  }
  const max = Math.max(1, ...rows.map((r) => r.views))
  return (
    <ol className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.id}>
          <Link to={`/admin/herramientas/${r.id}`} className="group block rounded-lg px-1 py-0.5" aria-label={`${r.name}: ${formatNumber(r.views)} visitas`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="w-4 shrink-0 text-xs font-semibold tabular-nums text-subtle">{i + 1}</span>
                <span className="truncate font-medium text-fg group-hover:text-brand-500">{r.name}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-fg">{formatNumber(r.views)}</span>
            </div>
            <div className="ml-6 mt-1.5 h-1.5 rounded-r bg-surface-2/60" aria-hidden="true">
              <div className="h-full rounded-r bg-brand-500" style={{ width: r.views ? `max(${(r.views / max) * 100}%, 4px)` : 0 }} />
            </div>
          </Link>
        </li>
      ))}
    </ol>
  )
}

function RecentTools({ rows }) {
  if (!rows.length) {
    return (
      <EmptyState
        icon={Wrench}
        title="Todavía no hay herramientas"
        description="Crea la primera para que aparezca aquí."
        className="py-8"
        action={
          <Button as={Link} to="/admin/herramientas/nueva" size="sm">
            <Plus className="size-4" /> Nueva herramienta
          </Button>
        }
      />
    )
  }
  return (
    <ul className="-mx-2 divide-y divide-line">
      {rows.map((t) => {
        const color = t.category?.color || '#ff7a00'
        return (
          <li key={t.id}>
            <Link to={`/admin/herramientas/${t.id}`} className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-surface-2/70">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ backgroundColor: `${color}1f`, color }}>
                <Icon name={t.icon} className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg group-hover:text-brand-500">{t.name}</span>
                <span className="block truncate text-xs text-muted">
                  {t.category?.name || 'Sin categoría'} · {timeAgo(t.createdAt)}
                </span>
              </span>
              {!t.isActive && <Badge tone="neutral">Inactiva</Badge>}
              {t.isFeatured && <Star className="size-4 shrink-0 fill-accent-amber text-accent-amber" aria-label="Destacada" />}
              <ArrowRight className="size-4 shrink-0 text-subtle opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function QuickAction({ to, icon: IconCmp, title, text }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 p-3.5 transition hover:border-brand-500/50 hover:bg-brand-500/5"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-white shadow-sm shadow-brand-500/30">
        <IconCmp className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-fg">{title}</span>
        <span className="block text-xs text-muted">{text}</span>
      </span>
      <ArrowRight className="size-4 text-subtle transition group-hover:translate-x-0.5 group-hover:text-brand-500" aria-hidden="true" />
    </Link>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Cargando estadísticas">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="space-y-3 p-5">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-9 rounded-xl" />
            </div>
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-36" />
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="space-y-3 p-5 lg:col-span-3">
          <Skeleton className="mb-4 h-5 w-48" />
          {[80, 60, 45, 30, 20].map((w) => (
            <div key={w} className="flex items-center gap-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3" style={{ width: `${w}%` }} />
            </div>
          ))}
        </Card>
        <Card className="space-y-4 p-5 lg:col-span-2">
          <Skeleton className="mb-4 h-5 w-32" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
