import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import Button from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import Modal from './Modal'

/*
  <ConfirmDialog open title="¿Eliminar?" description="..." confirmLabel="Eliminar"
    onConfirm={async () => {...}} onClose={() => ...} />
  Si onConfirm devuelve una promesa, muestra estado de carga hasta que termine.
*/
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = '¿Estás seguro?',
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  children,
}) {
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await onConfirm?.()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      dismissible={!busy}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={handleConfirm} disabled={busy} data-autofocus>
            {busy && <Spinner className="size-4 border-white/40 border-t-white" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div
          className={
            tone === 'danger'
              ? 'grid size-11 shrink-0 place-items-center rounded-full bg-accent-red/12 text-accent-red'
              : 'grid size-11 shrink-0 place-items-center rounded-full bg-brand-500/12 text-brand-500'
          }
        >
          <AlertTriangle className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          {children}
        </div>
      </div>
    </Modal>
  )
}
