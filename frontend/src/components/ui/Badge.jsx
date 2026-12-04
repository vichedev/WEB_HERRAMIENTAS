import { cn } from '@/lib/cn'

const tones = {
  brand: 'bg-brand-500/15 text-brand-500 dark:text-brand-400',
  neutral: 'bg-surface-2 text-muted',
  success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  danger: 'bg-accent-red/15 text-accent-red',
  info: 'bg-accent-blue/15 text-accent-blue',
}
export default function Badge({ tone = 'brand', className, ...props }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)} {...props} />
}
