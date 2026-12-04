import { cn } from '@/lib/cn'

// <Switch checked onChange={(v) => ...} label="Activa" />  (label se usa como aria-label si no hay texto visible)
export default function Switch({ checked, onChange, disabled, label, size = 'md', className, id }) {
  const sm = size === 'sm'
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={!!checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        sm ? 'h-5 w-9' : 'h-6 w-11',
        checked ? 'bg-brand-500' : 'bg-line-strong',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-block rounded-full bg-white shadow-sm transition-transform duration-200',
          sm ? 'size-4' : 'size-5',
          checked ? (sm ? 'translate-x-4' : 'translate-x-5') : 'translate-x-0.5',
        )}
      />
    </button>
  )
}
