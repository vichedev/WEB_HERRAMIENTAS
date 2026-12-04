import { cn } from '@/lib/cn'

const variants = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/20',
  secondary: 'bg-surface-2 text-fg border border-line hover:border-line-strong',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-accent-red text-white hover:brightness-110',
}
const sizes = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'size-10',
}

// Uso: <Button variant="primary" size="md">Guardar</Button>
// Con as={Link} to="/x" para enlaces.
export default function Button({ as: Comp = 'button', variant = 'primary', size = 'md', className, ...props }) {
  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
        variants[variant],
        sizes[size],
        className,
      )}
      {...(Comp === 'button' && !props.type ? { type: 'button' } : {})}
      {...props}
    />
  )
}
