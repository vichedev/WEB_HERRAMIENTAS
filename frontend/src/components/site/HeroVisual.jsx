import { useEffect, useState } from 'react'
import { Check, Globe, ShieldCheck } from 'lucide-react'
import { LogoMark } from '@/components/brand/Logo'

// Sesiones de terminal ficticias que ilustran lo que hacen las herramientas.
const SESSIONS = [
  {
    cmd: 'maat ipv6 --random 3',
    out: [
      ['2001:db8:85a3:4f1c::8a2e:370'],
      ['fd12:3456:789a:1::42'],
      ['2001:db8:ac10:fe01::1f'],
      ['✓ 3 direcciones generadas en 2 ms', 'ok'],
    ],
  },
  {
    cmd: 'maat ports scanme.example -p 22,80,443',
    out: [
      ['PUERTO    ESTADO    SERVICIO', 'dim'],
      ['22/tcp    abierto   ssh'],
      ['80/tcp    abierto   http'],
      ['443/tcp   cerrado   https', 'warn'],
      ['✓ escaneo completado · 3 puertos', 'ok'],
    ],
  },
  {
    cmd: 'maat dns example.com --type MX',
    out: [
      ['PRIORIDAD  SERVIDOR', 'dim'],
      ['10         mail.example.com.'],
      ['20         backup.example.com.'],
      ['✓ 2 registros en 18 ms', 'ok'],
    ],
  },
  {
    cmd: `maat json --format '{"ok":true,"v":2}'`,
    out: [
      ['{'],
      ['  "ok": true,'],
      ['  "v": 2'],
      ['}'],
      ['✓ JSON válido', 'ok'],
    ],
  },
]

const toneCls = {
  ok: 'text-emerald-400',
  dim: 'text-white/40',
  warn: 'text-amber-300',
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Terminal() {
  const [reduced] = useState(prefersReducedMotion)
  const [s, setS] = useState(() =>
    reduced ? { i: 0, chars: SESSIONS[0].cmd.length, lines: SESSIONS[0].out.length } : { i: 0, chars: 0, lines: 0 },
  )

  useEffect(() => {
    const cur = SESSIONS[s.i]
    let delay
    let next
    if (s.chars < cur.cmd.length) {
      delay = 28 + Math.random() * 45
      next = { ...s, chars: s.chars + 1 }
    } else if (s.lines < cur.out.length) {
      delay = s.lines === 0 ? 380 : 110
      next = { ...s, lines: s.lines + 1 }
    } else {
      const ni = (s.i + 1) % SESSIONS.length
      delay = reduced ? 6000 : 2800
      next = reduced ? { i: ni, chars: SESSIONS[ni].cmd.length, lines: SESSIONS[ni].out.length } : { i: ni, chars: 0, lines: 0 }
    }
    const t = setTimeout(() => setS(next), delay)
    return () => clearTimeout(t)
  }, [s, reduced])

  const cur = SESSIONS[s.i]
  const typing = s.chars < cur.cmd.length

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d1017]/95 text-[#e6e8ee] shadow-2xl shadow-black/40 ring-1 ring-black/5 backdrop-blur">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="size-3 rounded-full bg-accent-red/90" />
        <span className="size-3 rounded-full bg-accent-amber/90" />
        <span className="size-3 rounded-full bg-accent-cyan/90" />
        <span className="ml-3 font-mono text-xs text-white/45">maat@tools: ~</span>
        <span className="ml-auto flex gap-1" aria-hidden="true">
          {SESSIONS.map((_, i) => (
            <span key={i} className={`h-1 rounded-full transition-all duration-500 ${i === s.i ? 'w-5 bg-brand-500' : 'w-1.5 bg-white/20'}`} />
          ))}
        </span>
      </div>
      <div className="min-h-[15.5rem] p-5 font-mono text-[0.8rem] leading-relaxed sm:text-[0.84rem]">
        <p className="whitespace-pre-wrap break-all">
          <span className="text-brand-400">➜</span> <span className="text-accent-cyan">~</span>{' '}
          {cur.cmd.slice(0, s.chars)}
          {typing && <span className="ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-brand-400 motion-safe:animate-blink" />}
        </p>
        <div className="mt-2 space-y-0.5">
          {cur.out.slice(0, s.lines).map(([line, tone], i) => (
            <p key={`${s.i}-${i}`} className={`whitespace-pre motion-safe:animate-fade-in ${toneCls[tone] || 'text-white/85'}`}>
              {line}
            </p>
          ))}
        </div>
        {!typing && s.lines >= cur.out.length && (
          <p className="mt-2">
            <span className="text-brand-400">➜</span> <span className="text-accent-cyan">~</span>{' '}
            <span className="inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-brand-400 motion-safe:animate-blink" />
          </p>
        )}
      </div>
    </div>
  )
}

function FloatChip({ className, children, delay = '0s' }) {
  return (
    <div
      className={`absolute flex items-center gap-2 rounded-xl border border-line bg-elevated/90 px-3 py-2 text-xs font-medium text-fg shadow-xl shadow-black/15 backdrop-blur motion-safe:animate-float ${className}`}
      style={{ animationDelay: delay }}
    >
      {children}
    </div>
  )
}

export default function HeroVisual() {
  return (
    <div className="relative isolate mx-auto w-full max-w-xl" aria-hidden="true">
      {/* Anillos del isotipo girando lentamente detrás */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[30rem] -translate-x-1/2 -translate-y-1/2">
        <div className="absolute inset-0 rounded-full bg-brand-500/20 blur-3xl motion-safe:animate-pulse-glow" />
        <svg viewBox="0 0 200 200" className="absolute inset-0 size-full opacity-60 motion-safe:animate-spin-slower">
          <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" className="text-line-strong" strokeWidth="0.4" strokeDasharray="2 4" />
          <path d="M100 4a96 96 0 0 1 83 48" fill="none" stroke="#0ea5e9" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M17 148a96 96 0 0 1-13-48" fill="none" stroke="#f0393f" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 200 200" className="absolute inset-[12%] size-[76%] opacity-60 motion-safe:animate-spin-reverse">
          <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" className="text-line" strokeWidth="0.6" />
          <path d="M183 148a96 96 0 0 1-60 44" fill="none" stroke="#14d3d3" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="196" cy="100" r="2.5" fill="#fbb614" />
        </svg>
      </div>

      <div className="relative motion-safe:animate-fade-up" style={{ animationDelay: '150ms' }}>
        <Terminal />
      </div>

      <FloatChip className="-right-3 -top-6 hidden sm:flex" delay="-1.5s">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        443/tcp · abierto
      </FloatChip>
      <FloatChip className="-bottom-6 -left-4 hidden sm:flex" delay="-3s">
        <Globe className="size-4 text-accent-blue" />
        Madrid, ES · AS3352
      </FloatChip>
      <FloatChip className="-left-10 top-1/3 hidden xl:flex" delay="-4.5s">
        <ShieldCheck className="size-4 text-accent-cyan" />
        Contraseña robusta
        <Check className="size-3.5 text-emerald-500" />
      </FloatChip>
      <div className="absolute -bottom-8 right-6 hidden rounded-2xl border border-line bg-elevated/90 p-2.5 shadow-xl backdrop-blur sm:block motion-safe:animate-float" style={{ animationDelay: '-2.2s' }}>
        <LogoMark className="size-10" />
      </div>
    </div>
  )
}
