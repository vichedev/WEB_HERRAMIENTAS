import { Link, useParams } from 'react-router'
import { ArrowRight, Search } from 'lucide-react'
import Button from '@/components/ui/Button'
import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'
import { ToolGrid, TintedIcon } from '@/components/site/ToolCard'
import CategoryCard, { countLabel } from '@/components/site/CategoryCard'
import { Breadcrumbs, Container, PageHero, SectionHeading } from '@/components/site/Page'
import { EmptyState, ErrorState, SkeletonGrid } from '@/components/site/States'
import NotFound from '@/components/site/NotFound'
import { asList, asObject, safeColor, tint, useCategories, useDocumentTitle } from '@/components/site/helpers'

export default function CategoryPage() {
  const { slug } = useParams()
  const { data, loading, error, reload } = useFetch(() => api.get(`/categories/${encodeURIComponent(slug)}`), [slug])
  // Evita mostrar la categoría anterior mientras carga la nueva
  const category = loading && data?.slug !== slug ? null : asObject(data)
  const cats = useCategories()
  const others = asList(cats.data).filter((c) => c.slug !== slug)

  const notFound = error?.status === 404
  // Respuesta inesperada (no JSON): se trata como fallo de conexión
  const badResponse = !loading && !error && !asObject(data)
  useDocumentTitle(notFound ? 'Categoría no encontrada' : category?.name || 'Categoría', category?.description)

  if (notFound) {
    return (
      <NotFound
        title="Categoría no encontrada"
        message="Esta categoría no existe o ya no está disponible. Echa un vistazo al resto del catálogo."
      />
    )
  }

  const c = safeColor(category?.color)
  const tools = asList(category?.tools)
  const showSkeleton = loading && !category

  return (
    <>
      <PageHero glow={category ? tint(c, 20) : undefined}>
        <Breadcrumbs
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Categorías', to: '/#categorias' },
            { label: category?.name || '…' },
          ]}
        />
        {showSkeleton ? (
          <div className="mt-8 flex items-center gap-5" aria-hidden="true">
            <div className="size-16 animate-pulse rounded-2xl bg-surface-2" />
            <div className="flex-1 space-y-3">
              <div className="h-8 w-60 max-w-full animate-pulse rounded bg-surface-2" />
              <div className="h-4 w-96 max-w-full animate-pulse rounded bg-surface-2" />
            </div>
          </div>
        ) : category ? (
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between motion-safe:animate-fade-up">
            <div className="flex items-start gap-5">
              <TintedIcon name={category.icon} color={c} size="xl" />
              <div className="max-w-2xl">
                <h1 className="text-4xl font-bold sm:text-5xl">{category.name}</h1>
                {category.description && <p className="mt-3 text-lg text-muted">{category.description}</p>}
                <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 font-mono text-xs text-muted">
                  <span className="size-1.5 rounded-full" style={{ backgroundColor: c }} aria-hidden="true" />
                  {countLabel(tools.length)}
                </p>
              </div>
            </div>
            <Button as={Link} to={`/herramientas?categoria=${encodeURIComponent(category.slug)}`} variant="secondary" className="shrink-0">
              <Search className="size-4" aria-hidden="true" /> Buscar en {category.name}
            </Button>
          </div>
        ) : (
          <h1 className="mt-8 text-4xl font-bold">Categoría</h1>
        )}
      </PageHero>

      <Container className="py-12">
        {error || badResponse ? (
          <ErrorState error={error} onRetry={reload} />
        ) : showSkeleton ? (
          <SkeletonGrid count={6} />
        ) : tools.length === 0 ? (
          <EmptyState
            title="Esta categoría aún no tiene herramientas"
            action={<Button as={Link} to="/herramientas" variant="secondary">Ver todo el catálogo</Button>}
          >
            Estamos trabajando en ello. Mientras tanto, explora otras categorías.
          </EmptyState>
        ) : (
          <ToolGrid tools={tools.map((t) => (t.category ? t : { ...t, category }))} showCategory={false} />
        )}
      </Container>

      {others.length > 0 && (
        <section className="border-t border-line py-14" aria-labelledby="h-otras">
          <Container>
            <SectionHeading
              eyebrow="Sigue explorando"
              id="h-otras"
              title="Otras categorías"
              action={
                <Link to="/herramientas" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 hover:underline">
                  Todas las herramientas <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              }
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((o) => <CategoryCard key={o.id ?? o.slug} category={o} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  )
}
