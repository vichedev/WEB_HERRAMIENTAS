// Piezas de interfaz comunes a todas las herramientas (aspecto coherente entre ellas).
import { useId, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Copy, Info, XCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import Button from '@/components/ui/Button'
import CopyButton from '@/components/ui/CopyButton'

/** Contenedor raíz de una herramienta. */
export function ToolShell({ className, ...props }) {
  return <div className={cn('flex w-full min-w-0 flex-col gap-4 sm:gap-5', className)} {...props} />
}

/** Tarjeta de sección con etiqueta pequeña en mayúsculas y acciones opcionales a la derecha. */
export function Panel({ title, actions, className, bodyClassName, children, as: Comp = 'section', ...props }) {
  const id = useId()
  return (
    <Comp
      className={cn('min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5', className)}
      aria-labelledby={title ? id : undefined}
      {...props}
    >
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <SectionLabel id={id}>{title}</SectionLabel>}
          {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
        </div>
      )}
      <div className={cn('min-w-0', bodyClassName)}>{children}</div>
    </Comp>
  )
}

/** Etiqueta de un grupo de controles (no asociada a un único input). */
export function GroupLabel({ className, ...props }) {
  return <p className={cn('mb-1.5 block text-sm font-medium text-fg', className)} {...props} />
}

/** Botón con texto que copia un valor al portapapeles. */
export function CopyTextButton({ value, label = 'Copiar todo', variant = 'primary', size = 'sm', className, disabled }) {
  const [done, setDone] = useState(false)
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={disabled}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(String(value ?? ''))
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch { /* sin permiso de portapapeles */ }
      }}
    >
      {done ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      {done ? '¡Copiado!' : label}
    </Button>
  )
}

export function SectionLabel({ className, ...props }) {
  return <h3 className={cn('font-sans text-xs font-semibold uppercase tracking-wider text-subtle', className)} {...props} />
}

const alertTones = {
  error: { cls: 'border-accent-red/30 bg-accent-red/10 text-accent-red', Icon: XCircle },
  warning: { cls: 'border-accent-amber/40 bg-accent-amber/10 text-amber-700 dark:text-accent-amber', Icon: AlertTriangle },
  info: { cls: 'border-accent-blue/30 bg-accent-blue/10 text-sky-700 dark:text-accent-blue', Icon: Info },
  success: { cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
}

/** Caja de aviso. tone: error | warning | info | success */
export function Alert({ tone = 'error', title, children, className }) {
  const { cls, Icon } = alertTones[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm', cls, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 wrap-break-word">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'text-fg/80')}>{children}</div>}
      </div>
    </div>
  )
}

/** Control segmentado accesible (radiogroup). options: [{ value, label, title? }] */
export function Segmented({ value, onChange, options, label, className, size = 'md' }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface-2 p-1', className)}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              'cursor-pointer rounded-lg font-medium transition',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
              active ? 'bg-surface text-fg shadow-sm ring-1 ring-line' : 'text-muted hover:text-fg',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Interruptor accesible con etiqueta. */
export function Toggle({ checked, onChange, label, description, className, disabled }) {
  const id = useId()
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-brand-500' : 'bg-line-strong',
        )}
      >
        <span className={cn('inline-block size-4 rounded-full bg-white shadow transition', checked ? 'translate-x-4.5' : 'translate-x-0.5')} />
      </button>
      <label htmlFor={id} className="min-w-0 cursor-pointer select-none text-sm">
        <span className="font-medium text-fg">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </label>
    </div>
  )
}

/** Fila etiqueta / valor con botón de copiar opcional. */
export function DataRow({ label, value, mono = true, copy = true, hint, children, className }) {
  const empty = value === null || value === undefined || value === ''
  return (
    <div className={cn('flex min-w-0 items-center justify-between gap-3 py-2.5', className)}>
      <dt className="shrink-0 text-sm text-muted">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1">
        <span className={cn('min-w-0 break-all text-right text-sm text-fg', mono && 'font-mono')}>
          {children ?? (empty ? <span className="text-subtle">—</span> : value)}
          {hint && <span className="ml-1.5 font-sans text-xs text-subtle">{hint}</span>}
        </span>
        {copy && !empty && <CopyButton value={value} label={`Copiar ${String(label).toLowerCase()}`} className="size-7 shrink-0" />}
      </dd>
    </div>
  )
}

export function DataList({ className, ...props }) {
  return <dl className={cn('divide-y divide-line', className)} {...props} />
}

/** Tarjeta pequeña de dato destacado. */
export function Stat({ label, value, mono = true, className }) {
  return (
    <div className={cn('min-w-0 rounded-xl border border-line bg-surface-2 px-3 py-2.5', className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">{label}</p>
      <p className={cn('mt-0.5 truncate text-sm font-semibold text-fg', mono && 'font-mono')} title={typeof value === 'string' ? value : undefined}>{value}</p>
    </div>
  )
}

/** Campo numérico con límites. */
export function NumberField({ id, value, onChange, min, max, className, ...props }) {
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      onBlur={() => {
        const n = Number(value)
        onChange(Number.isFinite(n) && value !== '' ? Math.min(max, Math.max(min, Math.round(n))) : min)
      }}
      className={cn(
        'h-10 w-full rounded-xl border border-line bg-surface-2 px-3.5 text-sm text-fg placeholder:text-subtle transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15',
        className,
      )}
      {...props}
    />
  )
}

/** Normaliza un valor de NumberField a un entero dentro de [min, max]. */
export const clampInt = (v, min, max) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) && v !== '' ? Math.min(max, Math.max(min, n)) : min
}

/** Área de resultado de texto monoespaciado (scroll horizontal en móvil). */
export function CodeBlock({ className, ...props }) {
  return (
    <pre
      className={cn('max-h-112 overflow-auto rounded-xl border border-line bg-surface-2 p-3.5 font-mono text-[13px] leading-relaxed text-fg', className)}
      {...props}
    />
  )
}

/** Zona de arrastrar y soltar archivos. */
export function FileDrop({ onFile, accept, label = 'Arrastra un archivo aquí o haz clic para elegirlo', hint, dragging, setDragging, className }) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      onDragOver={(e) => { e.preventDefault(); setDragging?.(true) }}
      onDragLeave={() => setDragging?.(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging?.(false)
        const f = e.dataTransfer.files?.[0]
        if (f) onFile(f)
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition',
        dragging ? 'border-brand-500 bg-brand-500/5' : 'border-line-strong bg-surface-2 hover:border-brand-500/60',
        className,
      )}
    >
      <span className="text-sm font-medium text-fg">{label}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />
    </label>
  )
}
