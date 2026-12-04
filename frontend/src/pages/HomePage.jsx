import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowRight, Command, Copy, Gift, Lock, MonitorSmartphone, MousePointerClick, Search, Sparkles, Zap,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'
import { cn } from '@/lib/cn'
import HeroVisual from '@/components/site/HeroVisual'
import CategoryCard from '@/components/site/CategoryCard'
import { ToolGrid } from '@/components/site/ToolCard'
import { usePalette } from '@/components/site/CommandPalette'
import { Container, Eyebrow, SectionHeading } from '@/components/site/Page'
import { CategoryCardSkeleton, EmptyState, ErrorState, SkeletonGrid } from '@/components/site/States'
import { asList, formatNumber, modKey, useCategories, useDocumentTitle } from '@/components/site/helpers'

const SUGGESTIONS = [
  ['IPv6', 'ipv6'],
  ['DNS', 'dns'],
  ['Puertos', 'puerto'],
  ['JSON', 'json'],
  ['Contraseñas', 'contraseña'],
]

// Entrada escalonada: className={FU} style={delay(120)}
const FU = 'motion-safe:animate-fade-up'
const delay = (ms) => ({ animationDelay: `${ms}ms` })

function Hero({ toolCount, catCount, statsLoading }) {
  const navigate = useNavigate()
  const { open } = usePalette()
  const [q, setQ] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const v = q.trim()
    if (v) navigate(`/herramientas?search=${encodeURIComponent(v)}`)
    else open()
  }

  const stats = [
    { value: statsLoading ? '—' : formatNumber(toolCount), label: 'herramientas' },
    { value: statsLoading ? '—' : formatNumber(catCount), label: 'categorías' },
    { value: '100%', label: 'gratis' },
  ]

  return (
    <section className="relative isolate overflow-hidden">
      {/* Fondo: retícula + brillos de marca */}
      <div className="bg-grid mask-fade-radial absolute inset-0 -z-10" aria-hidden="true" />
      <div className="bg-brand-glow absolute inset-0 -z-10" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-bg" aria-hidden="true" />

      <Container className="grid items-center gap-16 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pb-28 lg:pt-24">
        <div>
          <div className={FU}>
            <Link
              to="/herramientas"
              className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pl-1 pr-3 text-xs text-muted backdrop-blur transition hover:border-line-strong hover:text-fg"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 font-medium text-brand-500">
                <Sparkles className="size-3" aria-hidden="true" /> Nuevo
              </span>
              Más herramientas cada semana
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          <h1 className={cn(FU, 'mt-6 text-4xl leading-[1.05] font-bold sm:text-5xl lg:text-6xl xl:text-[4.25rem]')} style={delay(60)}>
            Herramientas de redes y desarrollo,{' '}
            <span className="text-gradient-brand">sin instalar nada</span>
          </h1>

          <p className={cn(FU, 'mt-6 max-w-xl text-lg leading-relaxed text-muted')} style={delay(120)}>
            Calcula subredes, consulta DNS, comprueba puertos, genera contraseñas o formatea JSON.
            Utilidades rápidas y gratuitas para administradores de sistemas, equipos de seguridad y desarrolladores.
          </p>

          {/* Buscador grande */}
          <form onSubmit={submit} role="search" className={cn(FU, 'mt-8 max-w-xl')} style={delay(180)}>
            <label htmlFor="hero-search" className="sr-only">Buscar herramientas</label>
            <div className="group relative flex items-center rounded-2xl border border-line-strong bg-surface p-1.5 shadow-lg shadow-black/5 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
              <Search className="ml-3 size-5 shrink-0 text-subtle group-focus-within:text-brand-500" aria-hidden="true" />
              <input
                id="hero-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="¿Qué necesitas? dns, subred, base64…"
                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base text-fg placeholder:text-subtle focus:outline-none"
                autoComplete="off"
              />
              <span className="mr-2 hidden items-center gap-1 sm:flex" aria-hidden="true">
                <kbd className="kbd">{modKey}</kbd><kbd className="kbd">K</kbd>
              </span>
              <Button type="submit" className="h-11 rounded-xl px-5">
                Buscar
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-subtle">
              <span>Prueba:</span>
              {SUGGESTIONS.map(([label, term]) => (
                <Link
                  key={term}
                  to={`/herramientas?search=${encodeURIComponent(term)}`}
                  className="rounded-full border border-line bg-surface/60 px-2.5 py-1 text-muted transition hover:border-brand-500/50 hover:text-fg"
                >
                  {label}
                </Link>
              ))}
            </div>
          </form>

          <div className={cn(FU, 'mt-8 flex flex-wrap gap-3')} style={delay(240)}>
            <Button as={Link} to="/herramientas" size="lg">
              Explorar herramientas <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button as={Link} to="/#categorias" variant="secondary" size="lg">
              Ver categorías
            </Button>
          </div>

          <dl className={cn(FU, 'mt-10 grid max-w-md grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface/60 backdrop-blur')} style={delay(300)}>
            {stats.map((s) => (
              <div key={s.label} className="px-4 py-3">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-2xl font-bold tabular-nums">{s.value}</dd>
                <dd className="text-xs text-muted" aria-hidden="true">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <HeroVisual />
      </Container>
    </section>
  )
}

function CategoriesSection({ cats }) {
  const list = asList(cats.data)
  return (
    <section id="categorias" className="scroll-mt-24 py-16 sm:py-20" aria-labelledby="h-categorias">
      <Container>
        <SectionHeading
          index="01"
          eyebrow="Categorías"
          id="h-categorias"
          title="Encuentra la herramienta por área"
          description="Agrupadas por lo que necesitas resolver: redes, seguridad, desarrollo y más."
          action={
            <Link to="/herramientas" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 hover:underline">
              Ver todas las herramientas <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />
        {cats.error ? (
          <ErrorState error={cats.error} onRetry={cats.reload} />
        ) : cats.loading && !list.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Cargando categorías">
            {[0, 1, 2, 3].map((i) => <CategoryCardSkeleton key={i} />)}
          </div>
        ) : list.length === 0 ? (
          <EmptyState title="Aún no hay categorías">Vuelve pronto: estamos preparando las primeras herramientas.</EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((c, i) => (
              <CategoryCard key={c.id ?? c.slug} category={c} className="motion-safe:animate-fade-up" style={{ animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
        )}
      </Container>
    </section>
  )
}

async function loadFeatured() {
  const featured = asList(await api.get('/tools', { params: { featured: true, limit: 6 } }))
  if (featured.length) return featured
  return asList(await api.get('/tools', { params: { limit: 6 } }))
}

function FeaturedSection() {
  const { data, loading, error, reload } = useFetch(loadFeatured, [])
  const tools = asList(data)
  return (
    <section className="py-16 sm:py-20" aria-labelledby="h-destacadas">
      <Container>
        <SectionHeading
          index="02"
          eyebrow="Destacadas"
          id="h-destacadas"
          title="Las más útiles del día a día"
          description="Una selección de las herramientas que más se usan. Abre cualquiera y empieza al instante."
          action={
            <Button as={Link} to="/herramientas" variant="secondary">
              Ver catálogo completo <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          }
        />
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : loading && !tools.length ? (
          <SkeletonGrid count={3} featured />
        ) : tools.length === 0 ? (
          <EmptyState title="Pronto habrá herramientas aquí">Estamos preparando el catálogo. ¡Vuelve en unos días!</EmptyState>
        ) : (
          <ToolGrid tools={tools} variant="featured" />
        )}
      </Container>
    </section>
  )
}

const STEPS = [
  { icon: Command, title: 'Busca', text: `Pulsa ${modKey} + K o explora por categorías para dar con la herramienta adecuada.` },
  { icon: MousePointerClick, title: 'Abre y usa', text: 'Se carga al instante en tu navegador. Sin cuentas, sin instaladores, sin esperas.' },
  { icon: Copy, title: 'Copia el resultado', text: 'Un clic para copiar y volver a lo tuyo. Así de simple.' },
]

const VALUES = [
  { icon: MonitorSmartphone, color: '#0ea5e9', title: 'Sin instalación', text: 'Funciona en cualquier dispositivo con un navegador moderno: escritorio, tablet o móvil.' },
  { icon: Lock, color: '#14d3d3', title: 'Privacidad primero', text: 'Muchas herramientas se ejecutan íntegramente en tu navegador: tus datos no salen de tu equipo.' },
  { icon: Zap, color: '#fbb614', title: 'Rápidas y ligeras', text: 'Interfaces limpias pensadas para obtener la respuesta en segundos.' },
  { icon: Gift, color: '#f0393f', title: 'Gratis, sin registro', text: 'Todas las herramientas son gratuitas. Abre, usa y listo.' },
]

function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-24 py-16 sm:py-20" aria-labelledby="h-como">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <div>
            <Eyebrow index="03">Cómo funciona</Eyebrow>
            <h2 id="h-como" className="mt-2 text-3xl font-bold sm:text-4xl">De la duda a la respuesta en tres pasos</h2>
            <div className="relative mt-10">
            <span className="absolute bottom-6 left-5 top-6 w-px bg-gradient-to-b from-brand-500/60 via-line-strong to-transparent" aria-hidden="true" />
            <ol className="relative space-y-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative flex gap-5">
                  <span className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-surface font-mono text-sm font-semibold text-brand-500 shadow-sm">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <s.icon className="size-4 text-subtle" aria-hidden="true" />
                      {s.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {VALUES.map((v, i) => (
              <div
                key={v.title}
                className={cn(
                  'card-glow relative overflow-hidden rounded-2xl border border-line bg-surface p-6',
                  i % 2 === 1 && 'sm:mt-6',
                )}
                style={{ '--tc': v.color }}
              >
                <div className="absolute -right-8 -top-8 size-28 rounded-full blur-2xl" style={{ backgroundColor: `${v.color}22` }} aria-hidden="true" />
                <span className="relative grid size-11 place-items-center rounded-xl" style={{ color: v.color, backgroundColor: `${v.color}1a` }}>
                  <v.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="relative mt-5 text-lg font-semibold">{v.title}</h3>
                <p className="relative mt-1.5 text-sm leading-relaxed text-muted">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}

function CtaBand() {
  const { open } = usePalette()
  return (
    <section className="py-10 sm:py-16">
      <Container>
        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-600 to-accent-red px-6 py-14 text-white shadow-2xl shadow-brand-500/20 sm:px-12 sm:py-16">
          <div
            className="absolute inset-0 -z-10 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.25) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              maskImage: 'radial-gradient(ellipse at 80% 20%, #000 10%, transparent 65%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 80% 20%, #000 10%, transparent 65%)',
            }}
            aria-hidden="true"
          />
          <div className="absolute -bottom-24 -right-16 -z-10 size-72 rounded-full bg-accent-amber/40 blur-3xl" aria-hidden="true" />
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold sm:text-4xl">Tu próxima herramienta está a un atajo de distancia</h2>
              <p className="mt-3 text-base text-white/85">
                Pulsa{' '}
                <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-sm">{modKey}</kbd>{' '}
                <kbd className="rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-sm">K</kbd>{' '}
                en cualquier página para buscar entre todo el catálogo.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => open()}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 font-medium text-brand-700 shadow-lg shadow-black/10 transition hover:bg-white/90 cursor-pointer"
              >
                <Search className="size-4" aria-hidden="true" /> Abrir buscador
              </button>
              <Link
                to="/herramientas"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/40 px-6 font-medium text-white transition hover:bg-white/10"
              >
                Ver todas <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}

export default function HomePage() {
  useDocumentTitle(null)
  const cats = useCategories()
  const list = asList(cats.data)
  const toolCount = list.reduce((n, c) => n + (Number(c.toolCount) || 0), 0)

  return (
    <>
      <Hero toolCount={toolCount} catCount={list.length} statsLoading={cats.loading || !!cats.error} />
      <CategoriesSection cats={cats} />
      <FeaturedSection />
      <HowItWorks />
      <CtaBand />
    </>
  )
}
