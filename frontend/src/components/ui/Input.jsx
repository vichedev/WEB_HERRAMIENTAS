import { cn } from '@/lib/cn'

const base = 'w-full rounded-xl border border-line bg-surface-2 px-3.5 text-sm text-fg placeholder:text-subtle transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 disabled:opacity-60'

export function Input({ className, ...props }) {
  return <input className={cn(base, 'h-10', className)} {...props} />
}
export function Textarea({ className, ...props }) {
  return <textarea className={cn(base, 'min-h-24 py-2.5', className)} {...props} />
}
export function Select({ className, children, ...props }) {
  return <select className={cn(base, 'h-10 pr-8', className)} {...props}>{children}</select>
}
export function Label({ className, ...props }) {
  return <label className={cn('mb-1.5 block text-sm font-medium text-fg', className)} {...props} />
}
