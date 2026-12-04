import { Check } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import { COLOR_PRESETS } from '../lib/format'

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export default function ColorPicker({ value, onChange, id }) {
  const safe = HEX_RE.test(value || '') ? value : '#ff7a00'
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <label
          className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-line-strong shadow-inner"
          style={{ backgroundColor: safe }}
          title="Elegir color"
        >
          <input
            type="color"
            value={safe}
            onChange={(e) => onChange?.(e.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label="Selector de color"
          />
        </label>
        <Input
          id={id}
          value={value || ''}
          onChange={(e) => {
            let v = e.target.value.trim()
            if (v && !v.startsWith('#')) v = `#${v}`
            onChange?.(v.slice(0, 7))
          }}
          placeholder="#ff7a00"
          className={cn('max-w-36 font-mono uppercase', value && !HEX_RE.test(value) && 'border-accent-red')}
          aria-label="Color hexadecimal"
          maxLength={7}
        />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Colores de la marca">
        {COLOR_PRESETS.map((c) => {
          const active = (value || '').toLowerCase() === c
          return (
            <button
              key={c}
              type="button"
              onClick={() => onChange?.(c)}
              aria-label={`Color ${c}`}
              aria-pressed={active}
              title={c}
              className={cn(
                'grid size-8 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-surface transition hover:scale-110',
                active && 'ring-2 ring-fg/60',
              )}
              style={{ backgroundColor: c }}
            >
              {active && <Check className="size-4 text-white drop-shadow" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { HEX_RE }
