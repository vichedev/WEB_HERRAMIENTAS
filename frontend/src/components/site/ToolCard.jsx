import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ArrowUpRight, Eye } from 'lucide-react'
import Icon from '@/components/ui/Icon'
import Badge from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { externalUrl, toolPath, trackToolView } from '@/lib/toolLink'
import { compactNumber, safeColor, tint } from './helpers'

// Cuadro de icono teñido con el color de la categoría.
export function TintedIcon({ name, color, size = 'md', className }) {
  const c = safeColor(color)
  const sizes = { sm: 'size-8 rounded-lg [&_svg]:size-4', md: 'size-11 rounded-xl [&_svg]:size-5', lg: 'size-14 rounded-2xl [&_svg]:size-7', xl: 'size-16 rounded-2xl [&_svg]:size-8' }
  return (
    <span
      className={cn('grid shrink-0 place-items-center ring-1 ring-inset', sizes[size], className)}
      style={{ color: c, backgroundColor: tint(c, 13), '--tw-ring-color': tint(c, 25) }}
      aria-hidden="true"
    >
      <Icon name={name} strokeWidth={1.9} />
    </span>
  )
}

export function CategoryChip({ category, className }) {
  if (!category) return null
  const c = safeColor(category.color)
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-line bg-surface-2/70 px-2.5 py-0.5 text-xs text-muted', className)}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: c }} aria-hidden="true" />
      <span className="truncate">{category.name}</span>
    </span>
  )
}

/*
  Tarjeta de herramienta.
  variant: "default" | "featured" (muestra imageUrl como portada si existe)
*/
export default function ToolCard({ tool, variant = 'default', className, style, showCategory = true }) {
  const [imgOk, setImgOk] = useState(true)
  const color = safeColor(tool.category?.color)
  const href = externalUrl(tool)
  const isExternal = Boolean(href)
  const showCover = variant === 'featured' && tool.imageUrl && imgOk

  // Herramientas de tipo enlace: la tarjeta lleva directamente a la URL (pestaña nueva).
  const Comp = isExternal ? 'a' : Link
  const linkProps = isExternal
    ? { href, target: '_blank', rel: 'noopener noreferrer', onClick: () => trackToolView(tool.slug) }
    : { to: toolPath(tool) }

  return (
    <Comp
      {...linkProps}
      className={cn(
        'card-glow group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface outline-none',
        className,
      )}
      style={{ '--tc': color, ...style }}
      aria-label={`${tool.name}${isExternal ? ' (se abre en una pestaña nueva)' : ''}: ${tool.shortDescription || ''}`}
    >
      {showCover && (
        <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-surface-2">
          <img
            src={tool.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImgOk(false)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface/90 via-surface/10 to-transparent" />
          {tool.badge && (
            <span className="absolute left-3 top-3 rounded-full bg-brand-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow-lg shadow-black/25">{tool.badge}</span>
          )}
        </div>
      )}

      {/* Brillo superior teñido */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(240px 80px at 20% 0%, ${tint(color, 18)}, transparent)` }}
        aria-hidden="true"
      />

      <div className="relative flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3.5">
          <TintedIcon name={tool.icon} color={color} />
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-[1.05rem] leading-snug font-semibold text-fg">{tool.name}</h3>
              <span className="flex shrink-0 items-center gap-1.5">
                {tool.badge && !showCover && <Badge className="shrink-0">{tool.badge}</Badge>}
                {isExternal && <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-subtle transition group-hover:text-fg" aria-hidden="true" />}
              </span>
            </div>
            {showCategory && tool.category && <CategoryChip category={tool.category} className="mt-1.5" />}
          </div>
        </div>

        {tool.shortDescription && <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted">{tool.shortDescription}</p>}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-subtle">
          <span className="inline-flex items-center gap-1.5 font-mono" title={`${tool.views ?? 0} visitas`}>
            <Eye className="size-3.5" aria-hidden="true" />
            {compactNumber(tool.views)}
            <span className="sr-only">visitas</span>
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-muted transition-colors group-hover:text-fg">
            {isExternal ? 'Abrir herramienta' : 'Usar herramienta'}
            {isExternal ? (
              <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            ) : (
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
            )}
          </span>
        </div>
      </div>
    </Comp>
  )
}

export function ToolGrid({ tools, variant, className, showCategory = true, animate = true }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {tools.map((t, i) => (
        <ToolCard
          key={t.id ?? t.slug}
          tool={t}
          variant={variant}
          showCategory={showCategory}
          className={animate ? 'motion-safe:animate-fade-up' : undefined}
          style={animate ? { animationDelay: `${Math.min(i, 12) * 50}ms` } : undefined}
        />
      ))}
    </div>
  )
}
