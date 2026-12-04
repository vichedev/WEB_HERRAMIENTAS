import { Label } from '@/components/ui/Input'
import { cn } from '@/lib/cn'

// Envoltorio de campo de formulario: etiqueta, ayuda, contador y error.
export default function Field({ label, htmlFor, hint, error, required, counter, className, children }) {
  return (
    <div className={className}>
      {(label || counter) && (
        <div className="flex items-baseline justify-between gap-2">
          {label && (
            <Label htmlFor={htmlFor}>
              {label}
              {required && <span className="ml-0.5 text-brand-500">*</span>}
            </Label>
          )}
          {counter}
        </div>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-accent-red">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-subtle">{hint}</p>
      ) : null}
    </div>
  )
}

export function errorClass(err) {
  return cn(err && 'border-accent-red focus:border-accent-red focus:ring-accent-red/15')
}

export function ApiErrorBox({ messages, className }) {
  if (!messages?.length) return null
  return (
    <div role="alert" className={cn('rounded-xl border border-accent-red/30 bg-accent-red/10 px-4 py-3 text-sm text-accent-red', className)}>
      {messages.length === 1 ? (
        <p>{messages[0]}</p>
      ) : (
        <ul className="list-disc space-y-0.5 pl-4">
          {messages.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
