import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, Check, Construction, ExternalLink, Eye, Globe, Link2, Share2, ShieldAlert, Tag } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { PageLoader, Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import { externalUrl, trackToolView } from '@/lib/toolLink'
import { useFetch } from '@/lib/useFetch'
import { cn } from '@/lib/cn'
import { getToolComponent } from '@/tools/registry'
import { CategoryChip, TintedIcon, ToolGrid } from '@/components/site/ToolCard'
import { Breadcrumbs, Container, SectionHeading, container } from '@/components/site/Page'
import { ErrorBoundary, ErrorState, SkeletonGrid } from '@/components/site/States'
import NotFound from '@/components/site/NotFound'
import RichText from '@/components/site/RichText'
import { asList, asObject, formatNumber, hostnameOf, safeColor, tint, useDocumentTitle } from '@/components/site/helpers'

function ShareButton({ title, text }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const share = async () => {
    const url = window.location.href
    const touch = window.matchMedia?.('(pointer: coarse)').matches
    if (navigator.share && touch) {
      try {
        await navigator.share({ title, text, url })
        return
      } catch (e) {
        if (e?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch { /* sin portapapeles */ }
  }

  return (
    <Button variant="secondary" onClick={share} aria-live="polite">
      {copied ? <Check className="size-4 text-emerald-500" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
      {copied ? '¡Enlace copiado!' : 'Compartir'}
    </Button>
  )
}

function ExternalPanel({ tool, color }) {
  const url = externalUrl(tool) || ''
  const safe = Boolean(url)
  const host = hostnameOf(url)
  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-10">
      <div className="bg-grid mask-fade-radial absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
      <div className="absolute -right-20 -top-20 -z-10 size-72 rounded-full blur-3xl" style={{ backgroundColor: tint(color, 22) }} aria-hidden="true" />
      <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl" role="status">
          <Badge tone="info"><Globe className="size-3" aria-hidden="true" /> Enlace</Badge>
          <h2 className="mt-4 flex items-center gap-3 text-2xl font-bold">
            {safe && <Spinner className="size-6" />}
            {safe ? `Redirigiendo a ${tool.name}…` : 'Enlace no disponible'}
          </h2>
          <p className="mt-2 text-muted">
            {safe
              ? 'Te estamos llevando a la herramienta. Si no ocurre automáticamente, pulsa el botón.'
              : 'Esta herramienta no tiene un enlace válido configurado.'}
          </p>
          {host && (
            <p className="mt-5 inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-1.5 font-mono text-sm text-muted">
              <Link2 className="size-4 shrink-0 text-subtle" aria-hidden="true" />
              <span className="truncate">{host}</span>
            </p>
          )}
        </div>
        {safe ? (
          <Button as="a" href={url} rel="noopener noreferrer" size="lg" className="shrink-0">
            Ir ahora <ExternalLink className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <p className="inline-flex items-center gap-2 text-sm text-accent-red">
            <ShieldAlert className="size-4" aria-hidden="true" /> Enlace no disponible
          </p>
        )}
      </div>
    </div>
  )
}

function UnderConstruction() {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-16 text-center">
      <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent-amber/15 text-accent-amber ring-1 ring-accent-amber/25">
        <Construction className="size-8" aria-hidden="true" />
      </div>
      <h2 className="mt-6 text-2xl font-bold">Herramienta en construcción</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">
        Estamos terminando de preparar esta herramienta. Vuelve muy pronto o explora otras del catálogo.
      </p>
      <Button as={Link} to="/herramientas" variant="secondary" className="mt-6">
        Ver otras herramientas <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  )
}

function ToolBody({ tool, color }) {
  if (tool.type === 'external') return <ExternalPanel tool={tool} color={color} />
  const Comp = getToolComponent(tool.componentKey)
  if (!Comp) return <UnderConstruction />
  return (
    <div className="relative rounded-2xl border border-line bg-surface shadow-sm">
      <div className="absolute inset-x-6 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${tint(color, 70)}, transparent)` }} aria-hidden="true" />
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorBoundary resetKey={tool.slug}>
          <Suspense fallback={<PageLoader />}>
            <Comp tool={tool} />
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  )
}

const dateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
const fmtDate = (d) => {
  const t = d ? new Date(d) : null
  return t && !Number.isNaN(t.getTime()) ? dateFmt.format(t) : null
}

function Details({ tool }) {
  const tags = Array.isArray(tool.tags) ? tool.tags.filter(Boolean) : []
  const updated = fmtDate(tool.updatedAt)
  const rows = [
    tool.category && ['Categoría', <CategoryChip key="c" category={tool.category} />],
    ['Tipo', tool.type === 'external' ? 'Recurso externo' : 'Herramienta integrada'],
    ['Visitas', <span key="v" className="font-mono">{formatNumber(tool.views)}</span>],
    updated && ['Actualizada', updated],
  ].filter(Boolean)
  return (
    <aside className="h-fit rounded-2xl border border-line bg-surface p-5" aria-labelledby="h-detalles">
      <h2 id="h-detalles" className="font-mono text-xs tracking-wider text-subtle uppercase">Detalles</h2>
      <dl className="mt-4 divide-y divide-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 text-right text-fg">{v}</dd>
          </div>
        ))}
      </dl>
      {tags.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs text-subtle"><Tag className="size-3.5" aria-hidden="true" /> Etiquetas</p>
          <ul className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <li key={t}>
                <Link to={`/herramientas?search=${encodeURIComponent(t)}`} className="inline-block rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-xs text-muted transition hover:border-brand-500/50 hover:text-fg">
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  )
}

function HeaderSkeleton() {
  return (
    <div className="mt-8 flex items-center gap-5" aria-hidden="true">
      <div className="size-16 animate-pulse rounded-2xl bg-surface-2" />
      <div className="flex-1 space-y-3">
        <div className="h-8 w-72 max-w-full animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-[28rem] max-w-full animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  )
}

export default function ToolPage() {
  const { slug } = useParams()
  const { data, loading, error, reload } = useFetch(() => api.get(`/tools/${encodeURIComponent(slug)}`), [slug])
  const tool = loading && data?.slug !== slug ? null : asObject(data)
  const notFound = error?.status === 404
  // Respuesta inesperada (no JSON): se trata como fallo de conexión
  const badResponse = !loading && !error && !asObject(data)

  useDocumentTitle(notFound ? 'Herramienta no encontrada' : tool?.name || 'Herramienta', tool?.shortDescription)

  // Cuenta la visita una sola vez por herramienta (ignora errores)
  const viewed = useRef(null)
  useEffect(() => {
    if (!tool?.slug || viewed.current === tool.slug) return
    viewed.current = tool.slug
    trackToolView(tool.slug)
  }, [tool?.slug])

  // Herramientas de tipo enlace (p. ej. al abrir un enlace compartido): redirige a su URL
  const redirectUrl = externalUrl(tool)
  useEffect(() => {
    if (!redirectUrl) return
    const timer = setTimeout(() => window.location.replace(redirectUrl), 700)
    return () => clearTimeout(timer)
  }, [redirectUrl])

  // Relacionadas: misma categoría, sin la actual, máx. 3
  const catSlug = tool?.category?.slug
  const related = useFetch(
    () => (catSlug ? api.get('/tools', { params: { category: catSlug, limit: 4 } }) : Promise.resolve([])),
    [catSlug],
  )
  const relatedTools = asList(related.data)
    .filter((t) => t.slug !== tool?.slug && (!t.category?.slug || t.category.slug === catSlug))
    .slice(0, 3)

  if (notFound) {
    return <NotFound title="Herramienta no encontrada" message="No encontramos esta herramienta. Puede que se haya renombrado o retirado del catálogo." />
  }

  const color = safeColor(tool?.category?.color)

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="bg-grid mask-fade-radial absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <div className="absolute -top-40 left-1/4 -z-10 h-80 w-[40rem] max-w-[120vw] rounded-full blur-3xl" style={{ backgroundColor: tint(color, tool ? 16 : 8) }} aria-hidden="true" />
        <div className={cn(container, 'pb-10 pt-10 sm:pt-12')}>
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Herramientas', to: '/herramientas' },
              ...(tool?.category ? [{ label: tool.category.name, to: `/categoria/${tool.category.slug}` }] : []),
              { label: tool?.name || '…' },
            ]}
          />

          {!tool && loading ? (
            <HeaderSkeleton />
          ) : tool ? (
            <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between motion-safe:animate-fade-up">
              <div className="flex min-w-0 items-start gap-5">
                <TintedIcon name={tool.icon} color={color} size="xl" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-3xl font-bold sm:text-4xl">{tool.name}</h1>
                    {tool.badge && <Badge>{tool.badge}</Badge>}
                    {tool.type === 'external' && <Badge tone="info"><ExternalLink className="size-3" aria-hidden="true" /> Externa</Badge>}
                  </div>
                  {tool.shortDescription && <p className="mt-2 max-w-2xl text-lg text-muted">{tool.shortDescription}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-subtle">
                    {tool.category && (
                      <Link to={`/categoria/${tool.category.slug}`} className="transition hover:opacity-80">
                        <CategoryChip category={tool.category} />
                      </Link>
                    )}
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Eye className="size-3.5" aria-hidden="true" /> {formatNumber(tool.views)} visitas
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <ShareButton title={`${tool.name} · MAAT-TOOLS`} text={tool.shortDescription} />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <Container className="py-10">
        {error || badResponse ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !tool ? (
          <div className="h-80 animate-pulse rounded-2xl border border-line bg-surface" aria-hidden="true" />
        ) : (
          <>
            <ToolBody tool={tool} color={color} />

            <div className={cn('mt-10 grid gap-8', tool.description?.trim() && 'lg:grid-cols-[minmax(0,1fr)_20rem]')}>
              {tool.description?.trim() && (
                <article className="rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-labelledby="h-acerca">
                  <h2 id="h-acerca" className="mb-5 text-xl font-semibold">Acerca de {tool.name}</h2>
                  <RichText text={tool.description} />
                </article>
              )}
              <div className={cn(!tool.description?.trim() && 'max-w-md')}>
                <Details tool={tool} />
              </div>
            </div>
          </>
        )}
      </Container>

      {tool && (related.loading || relatedTools.length > 0) && (
        <section className="border-t border-line py-14" aria-labelledby="h-relacionadas">
          <Container>
            <SectionHeading
              eyebrow="Relacionadas"
              id="h-relacionadas"
              title={tool.category ? `Más herramientas de ${tool.category.name}` : 'Herramientas relacionadas'}
              action={
                tool.category && (
                  <Link to={`/categoria/${tool.category.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 hover:underline">
                    Ver categoría <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                )
              }
            />
            {related.loading && !relatedTools.length ? <SkeletonGrid count={3} /> : <ToolGrid tools={relatedTools} />}
          </Container>
        </section>
      )}
    </>
  )
}
