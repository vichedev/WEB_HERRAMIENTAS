import { Fragment } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

export const container = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

export function Container({ className, ...props }) {
  return <div className={cn(container, className)} {...props} />
}

// Etiqueta monoespaciada sobre los títulos de sección: "01 / Categorías"
export function Eyebrow({ index, children, className }) {
  return (
    <p className={cn('inline-flex items-center gap-2 font-mono text-xs tracking-wider text-brand-500 uppercase', className)}>
      {index && <span className="text-subtle">{index} /</span>}
      {children}
    </p>
  )
}

export function SectionHeading({ index, eyebrow, title, description, action, className, id }) {
  return (
    <div className={cn('mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow index={index}>{eyebrow}</Eyebrow>}
        <h2 id={id} className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-base text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function Breadcrumbs({ items, className }) {
  return (
    <nav aria-label="Migas de pan" className={cn('text-sm', className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-muted">
        {items.map((it, i) => {
          const last = i === items.length - 1
          return (
            <Fragment key={`${it.label}-${i}`}>
              <li className="min-w-0">
                {it.to && !last ? (
                  <Link to={it.to} className="transition-colors hover:text-fg">{it.label}</Link>
                ) : (
                  <span className={cn('truncate', last && 'font-medium text-fg')} aria-current={last ? 'page' : undefined}>{it.label}</span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="text-subtle">
                  <ChevronRight className="size-3.5" />
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

// Cabecera de página con retícula y brillo (para listados/categorías)
export function PageHero({ children, className, glow }) {
  return (
    <section className={cn('relative isolate overflow-hidden border-b border-line', className)}>
      <div className="bg-grid mask-fade-radial absolute inset-0 -z-10 opacity-80" aria-hidden="true" />
      <div
        className="absolute -top-32 left-1/2 -z-10 h-72 w-[48rem] max-w-[120vw] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: glow || 'color-mix(in oklab, var(--color-brand-500) 16%, transparent)' }}
        aria-hidden="true"
      />
      <div className={cn(container, 'py-12 sm:py-16')}>{children}</div>
    </section>
  )
}
