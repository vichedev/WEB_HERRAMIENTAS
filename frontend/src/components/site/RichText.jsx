import { Link } from 'react-router'
import { cn } from '@/lib/cn'

// Markdown muy ligero y seguro (sin HTML): párrafos, ## títulos, listas, ```código```, **negrita**, *cursiva*, `código`, [enlaces](url).
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*)/g

function renderInline(text, keyPrefix) {
  return text.split(INLINE).map((part, i) => {
    const key = `${keyPrefix}-${i}`
    if (!part) return null
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={key} className="font-semibold text-fg">{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return <code key={key} className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-fg">{part.slice(1, -1)}</code>
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) {
      const [, label, href] = link
      if (href.startsWith('/')) return <Link key={key} to={href} className="font-medium text-brand-500 underline-offset-4 hover:underline">{label}</Link>
      if (/^https?:\/\//i.test(href))
        return <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-500 underline-offset-4 hover:underline">{label}</a>
      return label
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>
    return part
  })
}

function withBreaks(lines, key) {
  return lines.flatMap((l, i) => (i ? [<br key={`${key}-br-${i}`} />, ...renderInline(l, `${key}-${i}`)] : renderInline(l, `${key}-${i}`)))
}

function renderBlock(block, key) {
  const lines = block.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '')
  if (!lines.length) return null
  const first = lines[0].trim()

  const h = /^(#{1,4})\s+(.*)$/.exec(first)
  if (h && lines.length === 1) {
    const level = h[1].length
    return level <= 2
      ? <h2 key={key} className="mt-8 text-xl font-semibold first:mt-0">{renderInline(h[2], key)}</h2>
      : <h3 key={key} className="mt-6 text-lg font-semibold first:mt-0">{renderInline(h[2], key)}</h3>
  }
  if (h) {
    // Título seguido de texto en el mismo bloque
    return [renderBlock(first, `${key}-h`), renderBlock(lines.slice(1).join('\n'), `${key}-b`)]
  }
  if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
    return (
      <ul key={key} className="space-y-2">
        {lines.map((l, i) => (
          <li key={i} className="relative pl-5">
            <span className="absolute left-0 top-[0.6em] size-1.5 rounded-full bg-brand-500" aria-hidden="true" />
            {renderInline(l.replace(/^\s*[-*•]\s+/, ''), `${key}-${i}`)}
          </li>
        ))}
      </ul>
    )
  }
  if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
    return (
      <ol key={key} className="list-decimal space-y-2 pl-5 marker:font-mono marker:text-brand-500">
        {lines.map((l, i) => <li key={i} className="pl-1">{renderInline(l.replace(/^\s*\d+[.)]\s+/, ''), `${key}-${i}`)}</li>)}
      </ol>
    )
  }
  if (lines.every((l) => l.trim().startsWith('>'))) {
    return (
      <blockquote key={key} className="border-l-2 border-brand-500 pl-4 italic text-muted">
        {withBreaks(lines.map((l) => l.trim().replace(/^>\s?/, '')), key)}
      </blockquote>
    )
  }
  return <p key={key}>{withBreaks(lines.map((l) => l.trim()), key)}</p>
}

export default function RichText({ text, className }) {
  if (!text || !text.trim()) return null
  const segments = text.replace(/\r\n/g, '\n').split('```')
  const out = []
  segments.forEach((seg, si) => {
    if (si % 2 === 1) {
      const code = seg.replace(/^[^\n]*\n/, '') // quita el lenguaje de la primera línea
      out.push(
        <pre key={`c-${si}`} className="overflow-x-auto rounded-xl border border-line bg-surface-2 p-4 font-mono text-sm leading-relaxed text-fg">
          <code>{code.replace(/\n$/, '')}</code>
        </pre>,
      )
      return
    }
    seg.split(/\n\s*\n/).forEach((block, bi) => out.push(renderBlock(block, `b-${si}-${bi}`)))
  })
  return <div className={cn('space-y-4 text-[0.97rem] leading-relaxed text-muted', className)}>{out}</div>
}
