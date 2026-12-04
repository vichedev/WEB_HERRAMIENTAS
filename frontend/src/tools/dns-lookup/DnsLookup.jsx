import { useRef, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { Alert, GroupLabel, Panel, Segmented, ToolShell } from '../_shared/ui.jsx'
import { cleanHostInput, isHostname } from '../_shared/net.js'
import { apiErrorMessage } from '../_shared/errors.js'

const TYPES = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME']
const TYPE_OPTIONS = [...TYPES.map((t) => ({ value: t, label: t })), { value: 'ALL', label: 'Todos' }]
const TYPE_HELP = {
  A: 'Direcciones IPv4', AAAA: 'Direcciones IPv6', MX: 'Servidores de correo', TXT: 'Textos (SPF, DKIM, verificaciones…)',
  NS: 'Servidores de nombres', CNAME: 'Alias canónico',
}
const EXAMPLES = ['google.com', 'cloudflare.com', 'wikipedia.org']

/** Normaliza un registro (el backend puede devolver strings u objetos) → { main, extra?, ttl? } */
function normalizeRecord(type, r) {
  if (r === null || r === undefined) return { main: '' }
  if (typeof r === 'string' || typeof r === 'number') return { main: String(r) }
  if (Array.isArray(r)) return { main: r.join('') } // TXT: trozos de una misma cadena
  if (type === 'MX' || ('exchange' in r)) {
    return { main: r.exchange ?? '', extra: r.priority ?? r.preference, ttl: r.ttl }
  }
  if (type === 'TXT') {
    const v = Array.isArray(r.entries) ? r.entries.join('') : Array.isArray(r.value) ? r.value.join('') : (r.value ?? r.text ?? r.data ?? '')
    return { main: String(v), ttl: r.ttl }
  }
  const main = r.address ?? r.value ?? r.host ?? r.target ?? r.name ?? r.data ?? JSON.stringify(r)
  return { main: String(main), ttl: r.ttl }
}

function txtKind(v) {
  if (/^v=spf1/i.test(v)) return 'SPF'
  if (/^v=DMARC1/i.test(v)) return 'DMARC'
  if (/^v=DKIM1/i.test(v)) return 'DKIM'
  if (/verification|verify|site-verification/i.test(v)) return 'Verificación'
  return null
}

function RecordList({ type, records }) {
  let items = records.map((r) => normalizeRecord(type, r))
  if (type === 'MX') items = [...items].sort((a, b) => (Number(a.extra) || 0) - (Number(b.extra) || 0))
  const hasTtl = items.some((i) => i.ttl !== undefined && i.ttl !== null)
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-2">
      {items.map((it, i) => {
        const kind = type === 'TXT' ? txtKind(it.main) : null
        return (
          <li key={i} className="flex items-start gap-2 px-3 py-2">
            {type === 'MX' && (
              <span className="mt-0.5 shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-xs text-muted ring-1 ring-line" title="Prioridad (menor = preferente)">
                {it.extra ?? '—'}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <code className={`block font-mono text-[13px] text-fg ${type === 'TXT' ? 'whitespace-pre-wrap break-all' : 'break-all'}`}>
                {it.main || <span className="text-subtle">(vacío)</span>}
              </code>
              {(kind || (hasTtl && it.ttl != null)) && (
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {kind && <Badge tone="info">{kind}</Badge>}
                  {it.ttl != null && <span className="font-mono text-xs text-subtle">TTL {it.ttl} s</span>}
                </p>
              )}
            </div>
            <CopyButton value={it.main} label="Copiar registro" className="size-7 shrink-0" />
          </li>
        )
      })}
    </ul>
  )
}

export default function DnsLookup() {
  const [domain, setDomain] = useState('')
  const [type, setType] = useState('A')
  const [inputError, setInputError] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null) // { name, items: [{ type, records?, error? }] }
  const runRef = useRef(0)

  const run = async (nameRaw = domain, t = type) => {
    const name = cleanHostInput(nameRaw)
    if (!name) { setInputError('Introduce un dominio.'); return }
    if (!isHostname(name)) { setInputError('Dominio no válido. Ejemplo: ejemplo.com o mail.ejemplo.es'); return }
    if (name !== nameRaw.trim()) setDomain(name)
    setInputError('')
    setError('')
    setLoading(true)
    const runId = ++runRef.current
    const types = t === 'ALL' ? TYPES : [t]
    const settled = await Promise.allSettled(types.map((ty) => api.get('/utils/dns', { params: { name, type: ty } })))
    if (runId !== runRef.current) return
    const items = settled.map((s, i) => {
      if (s.status === 'fulfilled') {
        const recs = Array.isArray(s.value?.records) ? s.value.records : []
        return { type: types[i], records: recs }
      }
      const err = s.reason
      // Sin datos para ese tipo: lo tratamos como lista vacía, no como fallo.
      if (err?.status === 404 && err?.data && typeof err.data === 'object') return { type: types[i], records: [] }
      return { type: types[i], error: apiErrorMessage(err, 'Error en la consulta.') }
    })
    setLoading(false)
    if (items.every((it) => it.error)) {
      setError(items[0].error)
      setResults(null)
      return
    }
    setResults({ name, items })
  }

  const onType = (t) => {
    setType(t)
    if (results && cleanHostInput(domain) === results.name) run(domain, t)
  }

  return (
    <ToolShell>
      <Panel>
        <form onSubmit={(e) => { e.preventDefault(); run() }} noValidate className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Label htmlFor="dns-domain">Dominio</Label>
              <Input
                id="dns-domain"
                value={domain}
                onChange={(e) => { setDomain(e.target.value); setInputError('') }}
                placeholder="ejemplo.com"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                aria-invalid={!!inputError}
                aria-describedby={inputError ? 'dns-domain-error' : undefined}
                className="font-mono"
              />
            </div>
            <Button type="submit" disabled={loading} className="sm:w-auto">
              {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
              Consultar
            </Button>
          </div>
          {inputError && <p id="dns-domain-error" className="-mt-2 text-sm text-accent-red">{inputError}</p>}
          <div>
            <GroupLabel>Tipo de registro</GroupLabel>
            <Segmented label="Tipo de registro" value={type} onChange={onType} options={TYPE_OPTIONS} />
            <p className="mt-2 text-xs text-muted">
              {type === 'ALL' ? 'Consulta A, AAAA, MX, TXT, NS y CNAME en paralelo.' : TYPE_HELP[type]}
            </p>
          </div>
          {!results && !loading && (
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
              Prueba con:
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => { setDomain(ex); run(ex) }}
                  className="cursor-pointer rounded-md bg-surface-2 px-2 py-0.5 font-mono text-fg ring-1 ring-line hover:ring-brand-500"
                >
                  {ex}
                </button>
              ))}
            </p>
          )}
        </form>
      </Panel>

      {error && <Alert title="No se pudo realizar la consulta">{error}</Alert>}

      {results && (
        <div className={`space-y-4 ${loading ? 'opacity-60 transition-opacity' : ''}`} aria-busy={loading} aria-live="polite">
          {results.items.map((it) => (
            <Panel
              key={it.type}
              title={
                <span className="flex items-center gap-2">
                  <span className="rounded-md bg-brand-500/15 px-1.5 py-0.5 font-mono text-brand-600 dark:text-brand-400">{it.type}</span>
                  <span className="normal-case tracking-normal">{results.name}</span>
                </span>
              }
              actions={it.records?.length > 0 && (
                <>
                  <span className="text-xs text-muted">{it.records.length} {it.records.length === 1 ? 'registro' : 'registros'}</span>
                  <CopyButton
                    value={it.records.map((r) => {
                      const n = normalizeRecord(it.type, r)
                      return it.type === 'MX' ? `${n.extra ?? ''} ${n.main}`.trim() : n.main
                    }).join('\n')}
                    label={`Copiar registros ${it.type}`}
                  />
                </>
              )}
            >
              {it.error ? (
                <p className="text-sm text-accent-red">{it.error}</p>
              ) : it.records.length === 0 ? (
                <p className="text-sm text-muted">No hay registros {it.type} para este dominio.</p>
              ) : (
                <RecordList type={it.type} records={it.records} />
              )}
            </Panel>
          ))}
        </div>
      )}
    </ToolShell>
  )
}
