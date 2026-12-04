import { useMemo, useState } from 'react'
import { AlignLeft, ArrowDownAZ, CheckCircle2, Download, Minimize2, Trash2 } from 'lucide-react'
import Button from '@/components/ui/Button'
import CopyButton from '@/components/ui/CopyButton'
import { Label, Textarea } from '@/components/ui/Input'
import { Alert, Panel, Segmented, Stat, ToolShell } from '../_shared/ui.jsx'
import { downloadText } from '../_shared/errors.js'
import { formatBytes } from '../base64/b64.js'
import { byteLength, findJsonError, jsonStats, lineColFromIndex, parseErrorLocation, sortKeysDeep, tokenizeJson } from './json.js'

const SAMPLE = '{"nombre":"MAAT-TOOLS","version":1.2,"activo":true,"etiquetas":["redes","seguridad"],"autor":null,"config":{"tema":"oscuro","idiomas":["es","en"]}}'
const HIGHLIGHT_LIMIT = 300_000 // caracteres; por encima se muestra sin colores para no bloquear la página

const TOKEN_CLASS = {
  key: 'text-accent-blue',
  string: 'text-emerald-600 dark:text-emerald-400',
  number: 'text-brand-600 dark:text-brand-400',
  boolean: 'text-fuchsia-600 dark:text-fuchsia-400',
  null: 'text-subtle italic',
  punct: 'text-muted',
  other: 'text-accent-red',
}

function Highlighted({ text }) {
  const nodes = useMemo(() => {
    if (text.length > HIGHLIGHT_LIMIT) return text
    return tokenizeJson(text).map((t, i) => (t.type === 'ws' ? t.value : <span key={i} className={TOKEN_CLASS[t.type]}>{t.value}</span>))
  }, [text])
  return nodes
}

/** Analiza el texto y devuelve { value } o { error: { message, line, column, snippet } } */
function analyze(text) {
  try {
    return { value: JSON.parse(text) }
  } catch (e) {
    const found = findJsonError(text)
    const loc = found ? lineColFromIndex(text, found.index) : parseErrorLocation(e.message, text)
    let snippet = null
    if (loc) {
      const lines = text.split('\n')
      const line = lines[loc.line - 1] ?? ''
      // Recorta líneas muy largas (JSON minificado) alrededor de la columna
      const start = Math.max(0, loc.column - 40)
      const piece = line.slice(start, start + 80)
      snippet = { text: (start > 0 ? '…' : '') + piece, caret: loc.column - 1 - start + (start > 0 ? 1 : 0) }
    }
    return { error: { message: found?.message || e.message, line: loc?.line, column: loc?.column, snippet, raw: e.message } }
  }
}

export default function JsonFormatter() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState('2')
  const [output, setOutput] = useState(null) // { text, label }
  const [error, setError] = useState(null)
  const [validMsg, setValidMsg] = useState('')

  const indentValue = indent === 'tab' ? '\t' : Number(indent)

  const run = (action) => {
    setValidMsg('')
    if (!input.trim()) {
      setError({ message: 'Pega o escribe un JSON primero.' })
      setOutput(null)
      return
    }
    const r = analyze(input)
    if (r.error) { setError(r.error); setOutput(null); return }
    setError(null)
    let value = r.value
    if (action === 'validate') {
      setValidMsg('El JSON es válido.')
      setOutput({ text: JSON.stringify(value, null, indentValue), label: 'Formateado' })
      return
    }
    if (action === 'sort') value = sortKeysDeep(value)
    const text = action === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, indentValue)
    setOutput({ text, label: action === 'minify' ? 'Minificado' : action === 'sort' ? 'Claves ordenadas' : 'Formateado' })
  }

  const stats = useMemo(() => {
    if (!output) return null
    try {
      return { ...jsonStats(JSON.parse(output.text)), bytes: byteLength(output.text), lines: output.text.split('\n').length }
    } catch { return null }
  }, [output])

  return (
    <ToolShell>
      <Panel
        title="Entrada"
        actions={
          <>
            {!input && (
              <Button variant="ghost" size="sm" onClick={() => setInput(SAMPLE)}>Cargar ejemplo</Button>
            )}
            {input && (
              <Button variant="ghost" size="sm" onClick={() => { setInput(''); setOutput(null); setError(null); setValidMsg('') }}>
                <Trash2 className="size-4" aria-hidden="true" /> Borrar
              </Button>
            )}
          </>
        }
      >
        <Label htmlFor="json-input" className="sr-only">JSON de entrada</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => { setInput(e.target.value); setValidMsg('') }}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run('format') } }}
          placeholder='{"clave": "valor"}'
          spellCheck={false}
          rows={10}
          className="min-h-56 font-mono text-[13px] leading-relaxed"
          aria-invalid={!!error?.line}
          aria-describedby="json-input-help"
        />
        <p id="json-input-help" className="mt-1.5 text-xs text-subtle">
          {formatBytes(byteLength(input))} · Ctrl + Enter para formatear
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center gap-2">
            <span id="json-indent-label" className="text-sm text-muted">Sangría</span>
            <Segmented
              size="sm"
              label="Sangría"
              value={indent}
              onChange={setIndent}
              options={[{ value: '2', label: '2' }, { value: '4', label: '4' }, { value: 'tab', label: 'Tab' }]}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:flex-wrap">
            <Button onClick={() => run('format')}><AlignLeft className="size-4" aria-hidden="true" /> Formatear</Button>
            <Button variant="secondary" onClick={() => run('minify')}><Minimize2 className="size-4" aria-hidden="true" /> Minificar</Button>
            <Button variant="secondary" onClick={() => run('sort')}><ArrowDownAZ className="size-4" aria-hidden="true" /> Ordenar claves</Button>
            <Button variant="secondary" onClick={() => run('validate')}><CheckCircle2 className="size-4" aria-hidden="true" /> Validar</Button>
          </div>
        </div>
      </Panel>

      {error && (
        <Alert
          title={error.line ? `JSON no válido · línea ${error.line}, columna ${error.column}` : 'JSON no válido'}
        >
          <p>{error.message}</p>
          {error.snippet && (
            <pre className="mt-2 overflow-x-auto rounded-lg bg-surface-2 p-2 font-mono text-xs text-fg" aria-hidden="true">
              {error.snippet.text}
              {'\n'}
              <span className="text-accent-red">{' '.repeat(Math.max(0, error.snippet.caret))}^</span>
            </pre>
          )}
        </Alert>
      )}
      {validMsg && <Alert tone="success" title={validMsg}>Sintaxis correcta según el estándar JSON (RFC 8259).</Alert>}

      {output && (
        <Panel
          title={`Resultado · ${output.label}`}
          actions={
            <>
              <Button variant="secondary" size="sm" onClick={() => downloadText('datos.json', output.text, 'application/json;charset=utf-8')}>
                <Download className="size-4" aria-hidden="true" /> .json
              </Button>
              <CopyButton value={output.text} label="Copiar resultado" />
            </>
          }
        >
          {stats && (
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Tamaño" value={formatBytes(stats.bytes)} />
              <Stat label="Claves" value={stats.keys.toLocaleString('es-ES')} />
              <Stat label="Profundidad" value={stats.depth} />
              <Stat label="Líneas" value={stats.lines.toLocaleString('es-ES')} />
            </div>
          )}
          <pre
            className="max-h-144 overflow-auto rounded-xl border border-line bg-surface-2 p-3.5 font-mono text-[13px] leading-relaxed text-fg"
            style={{ tabSize: 4 }}
            tabIndex={0}
            aria-label="JSON resultante"
          >
            <code><Highlighted text={output.text} /></code>
          </pre>
          {output.text.length > HIGHLIGHT_LIMIT && (
            <p className="mt-2 text-xs text-subtle">Resaltado de sintaxis desactivado en documentos muy grandes.</p>
          )}
        </Panel>
      )}
    </ToolShell>
  )
}
