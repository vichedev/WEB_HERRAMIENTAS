import { useMemo, useState } from 'react'
import { ArrowDownUp, Download, FileText, Trash2, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import CopyButton from '@/components/ui/CopyButton'
import { Label, Textarea } from '@/components/ui/Input'
import { Alert, FileDrop, Panel, Segmented, Stat, Toggle, ToolShell } from '../_shared/ui.jsx'
import { base64ToBytes, encodeText, formatBytes, toUrlSafe } from './b64.js'

const MAX_FILE = 5 * 1024 * 1024

function decodeSafe(input) {
  if (!input.trim()) return { text: '' }
  let bytes
  try {
    bytes = base64ToBytes(input)
  } catch (e) {
    return { error: e.message }
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), bytes }
  } catch {
    return { binary: true, bytes, error: 'Se ha decodificado, pero el resultado no es texto UTF-8 válido (probablemente sean datos binarios).' }
  }
}

function downloadBytes(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Base64Tool() {
  const [mode, setMode] = useState('encode')
  const [input, setInput] = useState('')
  const [urlSafe, setUrlSafe] = useState(false)
  const [file, setFile] = useState(null) // { name, size, type, dataUrl }
  const [fileError, setFileError] = useState('')
  const [dragging, setDragging] = useState(false)

  const result = useMemo(() => {
    if (mode === 'encode') {
      try { return { text: input ? encodeText(input, { urlSafe }) : '' } } catch { return { error: 'No se pudo codificar el texto.' } }
    }
    if (mode === 'decode') return decodeSafe(input)
    return null
  }, [mode, input, urlSafe])

  const swap = () => {
    if (!result?.text) return
    setInput(result.text)
    setMode(mode === 'encode' ? 'decode' : 'encode')
  }

  const onFile = (f) => {
    setFileError('')
    if (f.size > MAX_FILE) {
      setFileError(`El archivo pesa ${formatBytes(f.size)}; el máximo es ${formatBytes(MAX_FILE)}.`)
      return
    }
    const reader = new FileReader()
    reader.onload = () => setFile({ name: f.name, size: f.size, type: f.type || 'application/octet-stream', dataUrl: String(reader.result) })
    reader.onerror = () => setFileError('No se pudo leer el archivo.')
    reader.readAsDataURL(f)
  }

  const rawB64 = file ? file.dataUrl.slice(file.dataUrl.indexOf(',') + 1) : ''
  const fileB64 = urlSafe ? toUrlSafe(rawB64) : rawB64
  const isImage = file?.type.startsWith('image/')

  return (
    <ToolShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Modo"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: 'Codificar' },
            { value: 'decode', label: 'Decodificar' },
            { value: 'file', label: 'Archivo → Base64' },
          ]}
        />
        <Toggle checked={urlSafe} onChange={setUrlSafe} label="URL-safe" description="Usa - y _ sin relleno =" />
      </div>

      {mode !== 'file' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
          <Panel
            title={mode === 'encode' ? 'Texto' : 'Base64'}
            actions={input && (
              <Button variant="ghost" size="sm" onClick={() => setInput('')} aria-label="Borrar entrada">
                <Trash2 className="size-4" aria-hidden="true" /> Borrar
              </Button>
            )}
            className="flex flex-col"
            bodyClassName="flex flex-1 flex-col"
          >
            <Label htmlFor="b64-input" className="sr-only">{mode === 'encode' ? 'Texto a codificar' : 'Base64 a decodificar'}</Label>
            <Textarea
              id="b64-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'encode' ? 'Escribe o pega el texto (admite tildes, ñ y emojis)' : 'Pega el texto en Base64 (estándar o URL-safe)'}
              spellCheck={false}
              className="min-h-48 flex-1 font-mono"
              aria-invalid={mode === 'decode' && !!result?.error && !result?.binary}
            />
            <p className="mt-1.5 text-xs text-subtle">{formatBytes(new TextEncoder().encode(input).length)}</p>
          </Panel>

          <div className="flex items-center justify-center">
            <Button variant="secondary" size="icon" onClick={swap} disabled={!result?.text} title="Intercambiar entrada y salida" aria-label="Intercambiar entrada y salida">
              <ArrowDownUp className="size-4 lg:-rotate-90" aria-hidden="true" />
            </Button>
          </div>

          <Panel
            title={mode === 'encode' ? 'Base64' : 'Texto'}
            actions={result?.text && <CopyButton value={result.text} label="Copiar resultado" />}
            className="flex flex-col"
            bodyClassName="flex flex-1 flex-col"
          >
            {result?.error && !result.binary ? (
              <Alert title="Base64 no válido">{result.error}</Alert>
            ) : result?.binary ? (
              <div className="space-y-3">
                <Alert tone="warning" title="Datos binarios">{result.error}</Alert>
                <Button variant="secondary" onClick={() => downloadBytes(result.bytes, 'decodificado.bin')}>
                  <Download className="size-4" aria-hidden="true" /> Descargar archivo ({formatBytes(result.bytes.length)})
                </Button>
              </div>
            ) : (
              <>
                <output
                  htmlFor="b64-input"
                  className="block min-h-48 flex-1 whitespace-pre-wrap break-all rounded-xl border border-line bg-surface-2 p-3.5 font-mono text-sm text-fg"
                >
                  {result?.text || <span className="text-subtle">El resultado aparecerá aquí</span>}
                </output>
                {result?.text && (
                  <p className="mt-1.5 text-xs text-subtle">{formatBytes(new TextEncoder().encode(result.text).length)}</p>
                )}
              </>
            )}
          </Panel>
        </div>
      ) : (
        <>
          <Panel title="Archivo">
            {file ? (
              <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                {isImage ? (
                  <img src={file.dataUrl} alt="" className="size-12 shrink-0 rounded-lg border border-line bg-surface object-contain" />
                ) : (
                  <FileText className="size-6 shrink-0 text-brand-500" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{file.name}</p>
                  <p className="text-xs text-muted">{file.type} · {formatBytes(file.size)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setFile(null)} aria-label="Quitar archivo">
                  <X className="size-4" aria-hidden="true" /> Quitar
                </Button>
              </div>
            ) : (
              <FileDrop onFile={onFile} dragging={dragging} setDragging={setDragging} hint={`Máximo ${formatBytes(MAX_FILE)}. Se procesa en tu navegador.`} />
            )}
          </Panel>
          {fileError && <Alert title="Archivo no válido">{fileError}</Alert>}
          {file && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Tamaño original" value={formatBytes(file.size)} />
                <Stat label="Tamaño en Base64" value={formatBytes(fileB64.length)} />
                <Stat label="Incremento" value={`+${Math.round((fileB64.length / Math.max(1, file.size) - 1) * 100)} %`} className="col-span-2 sm:col-span-1" />
              </div>
              <Panel title="Data URL" actions={<CopyButton value={file.dataUrl} label="Copiar data URL" />}>
                <p className="max-h-40 overflow-auto break-all rounded-xl border border-line bg-surface-2 p-3 font-mono text-xs text-fg">{file.dataUrl}</p>
                <p className="mt-1.5 text-xs text-subtle">Úsala directamente en <span className="font-mono">src</span> de una imagen o en CSS <span className="font-mono">url(…)</span>.</p>
              </Panel>
              <Panel title={urlSafe ? 'Base64 URL-safe' : 'Base64'} actions={<CopyButton value={fileB64} label="Copiar Base64" />}>
                <p className="max-h-40 overflow-auto break-all rounded-xl border border-line bg-surface-2 p-3 font-mono text-xs text-fg">{fileB64}</p>
              </Panel>
            </>
          )}
        </>
      )}
    </ToolShell>
  )
}
