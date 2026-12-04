import { useState } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

/*
  Entrada de etiquetas: Enter o coma añade, Backspace con el campo vacío elimina la última.
  Pegar "a, b, c" añade varias. Sin duplicados (sin distinguir mayúsculas).
*/
export default function TagInput({ value = [], onChange, placeholder = 'Añade una etiqueta…', id, max = 20, maxLength = 30 }) {
  const [draft, setDraft] = useState('')

  const add = (raw) => {
    const parts = String(raw)
      .split(',')
      .map((s) => s.trim().slice(0, maxLength))
      .filter(Boolean)
    if (!parts.length) return
    const next = [...value]
    for (const p of parts) {
      if (next.length >= max) break
      if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) next.push(p)
    }
    onChange?.(next)
  }

  const remove = (i) => onChange?.(value.filter((_, idx) => idx !== i))

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
      setDraft('')
    } else if (e.key === 'Backspace' && !draft && value.length) {
      e.preventDefault()
      remove(value.length - 1)
    }
  }

  const onChangeDraft = (e) => {
    const v = e.target.value
    if (v.includes(',')) {
      add(v)
      setDraft('')
    } else setDraft(v)
  }

  return (
    <div
      className={cn(
        'flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-2 py-1.5 transition',
        'focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15',
      )}
      onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
    >
      {value.map((tag, i) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-lg bg-surface py-0.5 pl-2 pr-1 text-xs font-medium text-fg ring-1 ring-line"
        >
          #{tag}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              remove(i)
            }}
            aria-label={`Quitar etiqueta ${tag}`}
            className="grid size-4 cursor-pointer place-items-center rounded text-subtle hover:bg-surface-2 hover:text-accent-red"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={onChangeDraft}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (draft.trim()) {
            add(draft)
            setDraft('')
          }
        }}
        placeholder={value.length ? '' : placeholder}
        disabled={value.length >= max}
        className="h-7 min-w-28 flex-1 bg-transparent px-1 text-sm text-fg placeholder:text-subtle focus:outline-none disabled:cursor-not-allowed"
      />
    </div>
  )
}
