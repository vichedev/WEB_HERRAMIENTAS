import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import Icon from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { safeColor, tint } from './helpers'
import { TintedIcon } from './ToolCard'

const countLabel = (n) => `${n ?? 0} ${n === 1 ? 'herramienta' : 'herramientas'}`

export default function CategoryCard({ category, className, style, compact = false }) {
  const c = safeColor(category.color)

  if (compact) {
    return (
      <Link
        to={`/categoria/${category.slug}`}
        className={cn('card-glow group flex items-center gap-3 rounded-xl border border-line bg-surface p-3 outline-none', className)}
        style={{ '--tc': c, ...style }}
      >
        <TintedIcon name={category.icon} color={c} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{category.name}</span>
        <span className="font-mono text-xs text-subtle">{category.toolCount ?? 0}</span>
      </Link>
    )
  }

  return (
    <Link
      to={`/categoria/${category.slug}`}
      className={cn('card-glow group relative isolate flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 outline-none', className)}
      style={{ '--tc': c, ...style }}
    >
      {/* Fondo teñido + icono decorativo */}
      <div
        className="absolute inset-0 -z-10 opacity-60 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(320px 160px at 100% 0%, ${tint(c, 16)}, transparent 70%)` }}
        aria-hidden="true"
      />
      <Icon
        name={category.icon}
        aria-hidden="true"
        strokeWidth={1.2}
        className="absolute -right-5 -top-5 -z-10 size-32 opacity-[0.07] transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110"
        style={{ color: c }}
      />

      <TintedIcon name={category.icon} color={c} size="lg" />
      <h3 className="mt-5 font-display text-lg font-semibold">{category.name}</h3>
      {category.description && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{category.description}</p>}
      <div className="mt-auto flex items-center justify-between pt-5 text-sm">
        <span className="font-mono text-xs text-subtle">{countLabel(category.toolCount)}</span>
        <span
          className="grid size-8 place-items-center rounded-full border border-line text-muted transition-all duration-300 group-hover:border-transparent group-hover:bg-[color:var(--tc)] group-hover:text-white"
          aria-hidden="true"
        >
          <ArrowRight className="size-4 transition-transform group-hover:-rotate-45" />
        </span>
      </div>
    </Link>
  )
}

export { countLabel }
