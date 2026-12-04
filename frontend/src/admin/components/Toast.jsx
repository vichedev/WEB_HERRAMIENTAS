import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

const ToastContext = createContext(null)

const STYLES = {
  success: { icon: CheckCircle2, cls: 'text-emerald-500' },
  error: { icon: XCircle, cls: 'text-accent-red' },
  info: { icon: Info, cls: 'text-accent-blue' },
}

let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback((type, message, opts = {}) => {
    const id = nextId++
    setToasts((t) => [...t.slice(-4), { id, type, message, title: opts.title, duration: opts.duration ?? (type === 'error' ? 6000 : 3500) }])
    return id
  }, [])

  const api = useMemo(
    () => ({
      success: (m, o) => push('success', m, o),
      error: (m, o) => push('error', m, o),
      info: (m, o) => push('info', m, o),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          aria-relevant="additions"
          className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6"
        >
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onClose={() => dismiss(t.id)} />
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

function ToastItem({ toast, onClose }) {
  const { icon: IconCmp, cls } = STYLES[toast.type] || STYLES.info
  const timer = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  const start = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => closeRef.current(), toast.duration)
  }, [toast.duration])

  useEffect(() => {
    start()
    return () => clearTimeout(timer.current)
  }, [start])

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => clearTimeout(timer.current)}
      onMouseLeave={start}
      className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-xl border border-line bg-elevated p-3.5 pr-2.5 shadow-xl shadow-black/10"
    >
      <IconCmp className={cn('mt-0.5 size-5 shrink-0', cls)} aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        {toast.title && <p className="font-semibold text-fg">{toast.title}</p>}
        <p className={cn('break-words', toast.title ? 'text-muted' : 'text-fg')}>{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar notificación"
        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-subtle transition hover:bg-surface-2 hover:text-fg"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return ctx
}
