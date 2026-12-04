import { cn } from '@/lib/cn'

// Isotipo MAAT-TOOLS: engranaje con anillos de color (heredado del logo original).
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('size-9', className)} aria-hidden="true">
      <path
        fill="currentColor"
        className="text-fg"
        d="M20.5 2h7l1.2 5.4a17 17 0 0 1 4.6 1.9l4.7-3 5 5-3 4.7a17 17 0 0 1 1.9 4.6L47 21.8v7l-5.4 1.2a17 17 0 0 1-1.9 4.6l3 4.7-5 5-4.7-3a17 17 0 0 1-4.6 1.9L27.5 48h-7l-1.2-5.4a17 17 0 0 1-4.6-1.9l-4.7 3-5-5 3-4.7a17 17 0 0 1-1.9-4.6L1 28.8v-7l5.4-1.2a17 17 0 0 1 1.9-4.6l-3-4.7 5-5 4.7 3a17 17 0 0 1 4.6-1.9z"
      />
      <circle cx="24" cy="25" r="13" className="fill-bg" />
      <path d="M20 15.5a10 10 0 0 0 0 19" fill="none" stroke="#f0393f" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M28 15.5a10 10 0 0 1 6 5.5" fill="none" stroke="#0ea5e9" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M34 29a10 10 0 0 1-6 5.5" fill="none" stroke="#14d3d3" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="25" r="4.2" fill="#fbb614" />
    </svg>
  )
}

export default function Logo({ className, showText = true }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {showText && (
        <span className="font-display text-lg font-bold tracking-tight">
          MAAT<span className="text-brand-500">-TOOLS</span>
        </span>
      )}
    </span>
  )
}
