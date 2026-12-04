import { useEffect, useMemo, useRef, useState } from 'react'
import { FileText, LoaderCircle, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import { Alert, FileDrop, Panel, Segmented, Toggle, ToolShell } from '../_shared/ui.jsx'
import { md5Hex, toHex } from '../_shared/md5.js'
import { formatBytes } from '../base64/b64.js'

const ALGOS = [
  { id: 'MD5', bits: 128, note: 'No seguro: solo para sumas de verificación' },
  { id: 'SHA-1', bits: 160, note: 'Obsoleto para firmas' },
  { id: 'SHA-256', bits: 256 },
  { id: 'SHA-384', bits: 384 },
  { id: 'SHA-512', bits: 512 },
]
const MAX_FILE = 512 * 1024 * 1024

async function hashAll(bytes) {
  const out = { MD5: md5Hex(bytes) }
  const subtle = globalThis.crypto?.subtle
  for (const a of ALGOS.slice(1)) {
    out[a.id] = subtle ? toHex(await subtle.digest(a.id, bytes)) : null
  }
  return out
}

const normalizeHash = (s) => {
  const t = s.trim().toLowerCase()
  const first = t.split(/\s+/)[0]
  if (/^[0-9a-f]{32,}$/.test(first)) return first // salida de sha256sum: "<hash>  archivo"
  return t.replace(/[\s:]/g, '')
}

export default function HashGenerator() {
  const [source, setSource] = useState('text')
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [hashes, setHashes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [upper, setUpper] = useState(false)
  const [expected, setExpected] = useState('')
  const runRef = useRef(0)
  const noSubtle = typeof globalThis.crypto?.subtle === 'undefined'

  // Texto: cálculo en vivo con un pequeño retardo.
  useEffect(() => {
    if (source !== 'text') return
    const id = ++runRef.current
    const t = setTimeout(async () => {
      try {
        const h = await hashAll(new TextEncoder().encode(text))
        if (id === runRef.current) { setHashes(h); setError('') }
      } catch {
        if (id === runRef.current) setError('No se pudo calcular el hash.')
      }
    }, 120)
    return () => clearTimeout(t)
  }, [text, source])

  const onFile = async (f) => {
    setError('')
    if (f.size > MAX_FILE) {
      setError(`El archivo pesa ${formatBytes(f.size)}; el máximo admitido es ${formatBytes(MAX_FILE)}.`)
      return
    }
    setFile(f)
    setHashes(null)
    setBusy(true)
    const id = ++runRef.current
    try {
      const buf = new Uint8Array(await f.arrayBuffer())
      const h = await hashAll(buf)
      if (id === runRef.current) setHashes(h)
    } catch {
      if (id === runRef.current) setError('No se pudo leer el archivo.')
    } finally {
      if (id === runRef.current) setBusy(false)
    }
  }

  const changeSource = (s) => {
    setSource(s)
    runRef.current++
    setBusy(false)
    setHashes(null)
    setError('')
    if (s === 'file') setFile(null)
  }

  const exp = normalizeHash(expected)
  const match = useMemo(() => {
    if (!exp || !hashes) return null
    return ALGOS.find((a) => hashes[a.id] === exp)?.id ?? false
  }, [exp, hashes])
  const expectedLooksValid = !exp || /^[0-9a-f]+$/.test(exp)

  return (
    <ToolShell>
      <Panel>
        <div className="space-y-4">
          <Segmented
            label="Origen de los datos"
            value={source}
            onChange={changeSource}
            options={[{ value: 'text', label: 'Texto' }, { value: 'file', label: 'Archivo' }]}
          />
          {source === 'text' ? (
            <div>
              <Label htmlFor="hash-text">Texto (UTF-8)</Label>
              <Textarea
                id="hash-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Escribe o pega el texto; los hashes se calculan al instante"
                rows={5}
                spellCheck={false}
                className="font-mono"
              />
              <p className="mt-1.5 text-xs text-subtle">{formatBytes(new TextEncoder().encode(text).length)}</p>
            </div>
          ) : file ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
              <FileText className="size-5 shrink-0 text-brand-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{file.name}</p>
                <p className="text-xs text-muted">{formatBytes(file.size)}</p>
              </div>
              {busy && <LoaderCircle className="size-4 animate-spin text-brand-500" aria-label="Calculando" />}
              <Button variant="ghost" size="sm" onClick={() => changeSource('file')} aria-label="Quitar archivo">
                <X className="size-4" aria-hidden="true" /> Cambiar
              </Button>
            </div>
          ) : (
            <FileDrop
              onFile={onFile}
              dragging={dragging}
              setDragging={setDragging}
              hint={`Se procesa en tu navegador, no se sube a ningún servidor (máx. ${formatBytes(MAX_FILE)}).`}
            />
          )}
          <Toggle checked={upper} onChange={setUpper} label="Hexadecimal en mayúsculas" />
        </div>
      </Panel>

      {noSubtle && (
        <Alert tone="warning" title="SHA no disponible">
          Tu navegador no expone Web Crypto en esta página (requiere HTTPS). Solo se puede calcular MD5.
        </Alert>
      )}
      {error && <Alert title="Error">{error}</Alert>}

      <Panel title="Hashes">
        <ul className="space-y-2">
          {ALGOS.map((a) => {
            const v = hashes?.[a.id]
            const shown = v ? (upper ? v.toUpperCase() : v) : null
            const isMatch = match === a.id
            return (
              <li
                key={a.id}
                className={cn(
                  'rounded-xl border p-3 transition',
                  isMatch ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-line bg-surface-2',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-fg">{a.id}</span>
                    <span className="font-mono text-[11px] text-subtle">{a.bits} bits</span>
                    {a.note && <span className="text-[11px] text-subtle">· {a.note}</span>}
                    {isMatch && <Badge tone="success">Coincide</Badge>}
                  </p>
                  {shown && <CopyButton value={shown} label={`Copiar ${a.id}`} className="size-7 shrink-0" />}
                </div>
                <p className="mt-1 break-all font-mono text-[13px] text-fg">
                  {shown ?? <span className="text-subtle">{busy ? 'Calculando…' : '—'}</span>}
                </p>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title="Comparar con un hash esperado">
        <Label htmlFor="hash-expected" className="sr-only">Hash esperado</Label>
        <Input
          id="hash-expected"
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          placeholder="Pega el hash publicado (MD5, SHA-1, SHA-256…)"
          spellCheck={false}
          autoComplete="off"
          className={cn('font-mono', match && 'border-emerald-500 focus:border-emerald-500', match === false && 'border-accent-red focus:border-accent-red')}
        />
        <div className="mt-2" aria-live="polite">
          {!exp ? (
            <p className="text-xs text-muted">Se ignoran mayúsculas, espacios y dos puntos. Útil para verificar descargas.</p>
          ) : !expectedLooksValid ? (
            <p className="text-sm text-accent-red">El hash solo debe contener caracteres hexadecimales (0–9, a–f).</p>
          ) : match ? (
            <Alert tone="success" title={`Coincide con ${match}`}>Los datos son idénticos a los del hash esperado.</Alert>
          ) : hashes ? (
            <Alert title="No coincide">
              Ninguno de los hashes calculados coincide{[32, 40, 64, 96, 128].includes(exp.length) ? '' : ` (el valor tiene ${exp.length} caracteres, que no corresponde a ningún algoritmo de la lista)`}.
            </Alert>
          ) : null}
        </div>
      </Panel>
    </ToolShell>
  )
}
