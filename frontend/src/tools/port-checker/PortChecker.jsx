import { useMemo, useRef, useState } from 'react'
import { LoaderCircle, Radar, ShieldAlert, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { Alert, GroupLabel, Panel, Stat, ToolShell } from '../_shared/ui.jsx'
import { cleanHostInput, ipVersion, isHostname, isPrivateOrReservedIPv4 } from '../_shared/net.js'
import { apiErrorMessage } from '../_shared/errors.js'
import { MAX_PORTS, PRESETS, SERVICES, mergePorts, parsePortList } from './ports.js'

function validateHost(raw) {
  const host = cleanHostInput(raw)
  if (!host) return { error: 'Introduce un dominio o una dirección IP.' }
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.localhost')) {
    return { error: 'Solo se pueden comprobar hosts públicos de Internet (no localhost ni nombres locales).' }
  }
  const v = ipVersion(host)
  if (v === 4 && isPrivateOrReservedIPv4(host)) {
    return { error: 'Esa IP es privada, de loopback o reservada. Solo se permiten hosts públicos.' }
  }
  if (v === 6 && /^(::1?$|fe[89ab]|f[cd])/i.test(host)) {
    return { error: 'Esa IPv6 es local o privada. Solo se permiten hosts públicos.' }
  }
  if (!v && !isHostname(host)) return { error: 'El host no es un dominio ni una IP válidos (p. ej. ejemplo.com o 93.184.216.34).' }
  return { host }
}

export default function PortChecker() {
  const [hostInput, setHostInput] = useState('')
  const [presets, setPresets] = useState(['web'])
  const [custom, setCustom] = useState('')
  const [hostError, setHostError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const abortRef = useRef(null)

  const parsedCustom = useMemo(() => parsePortList(custom), [custom])
  const ports = useMemo(
    () => mergePorts(...PRESETS.filter((p) => presets.includes(p.id)).map((p) => p.ports), parsedCustom.ports),
    [presets, parsedCustom],
  )
  const tooMany = ports.length > MAX_PORTS
  const portsError = parsedCustom.error || (tooMany ? `Has seleccionado ${ports.length} puertos; el máximo es ${MAX_PORTS}.` : '')

  const togglePreset = (id) => setPresets((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const submit = async (e) => {
    e.preventDefault()
    const h = validateHost(hostInput)
    setHostError(h.error || '')
    if (h.error) return
    if (portsError) return
    if (!ports.length) { setError('Elige al menos un puerto (un grupo predefinido o una lista personalizada).'); return }
    setError('')
    setLoading(true)
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const res = await api.post('/utils/port-check', { host: h.host, ports }, { signal: ctrl.signal })
      if (!res || !Array.isArray(res.results)) throw new Error('Respuesta inesperada del servidor.')
      setResult(res)
    } catch (err) {
      const msg = apiErrorMessage(err, 'No se pudo completar la comprobación.')
      if (msg) { setError(msg); setResult(null) }
    } finally {
      if (abortRef.current === ctrl) setLoading(false)
    }
  }

  const openCount = result?.results.filter((r) => r.open).length ?? 0

  return (
    <ToolShell>
      <Panel>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="pc-host">Host (dominio o IP pública)</Label>
            <Input
              id="pc-host"
              value={hostInput}
              onChange={(e) => { setHostInput(e.target.value); setHostError('') }}
              placeholder="ejemplo.com o 93.184.216.34"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              aria-invalid={!!hostError}
              aria-describedby={hostError ? 'pc-host-error' : undefined}
              className="font-mono"
            />
            {hostError && <p id="pc-host-error" className="mt-1.5 text-sm text-accent-red">{hostError}</p>}
          </div>

          <div>
            <GroupLabel id="pc-presets-label">Grupos de puertos</GroupLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="pc-presets-label">
              {PRESETS.map((p) => {
                const active = presets.includes(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => togglePreset(p.id)}
                    className={cn(
                      'cursor-pointer rounded-full border px-3 py-1.5 text-left text-sm transition',
                      active
                        ? 'border-brand-500 bg-brand-500/10 text-fg'
                        : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    <span className="font-medium">{p.label}</span>
                    <span className="ml-1.5 font-mono text-xs text-subtle">{p.ports.join(', ')}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="pc-custom">Puertos personalizados</Label>
            <Input
              id="pc-custom"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="p. ej. 8080, 8443, 8000-8005"
              spellCheck={false}
              autoComplete="off"
              inputMode="numeric"
              aria-invalid={!!parsedCustom.error}
              aria-describedby="pc-ports-help"
              className="font-mono"
            />
            <p id="pc-ports-help" className={cn('mt-1.5 text-xs', portsError ? 'text-accent-red' : 'text-muted')}>
              {portsError || 'Separa con comas o espacios; admite rangos. Se eliminan duplicados.'}
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-muted">
                Se comprobarán{' '}
                <span className={cn('font-semibold', tooMany ? 'text-accent-red' : 'text-fg')}>{ports.length}/{MAX_PORTS}</span>{' '}
                puertos
              </p>
              {ports.length > 0 && (
                <p className="mt-1 wrap-break-word font-mono text-xs text-subtle">{ports.join(', ')}</p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              {(presets.length > 0 || custom) && (
                <Button variant="ghost" size="md" onClick={() => { setPresets([]); setCustom('') }}>
                  <X className="size-4" aria-hidden="true" /> Limpiar
                </Button>
              )}
              <Button type="submit" disabled={loading || !!portsError || !ports.length} className="flex-1 sm:flex-none">
                {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Radar className="size-4" aria-hidden="true" />}
                {loading ? 'Comprobando…' : 'Comprobar puertos'}
              </Button>
            </div>
          </div>
        </form>
      </Panel>

      <Alert tone="info" title="Uso responsable">
        Solo se admiten hosts públicos (se rechazan IP privadas, loopback, enlace local y multicast). Usa esta herramienta
        únicamente con sistemas que sean tuyos o para los que tengas permiso. Cada puerto se prueba con una conexión TCP
        y un tiempo de espera de 2 s; hay un límite de 10 comprobaciones por minuto.
      </Alert>

      {error && <Alert title="No se pudo comprobar">{error}</Alert>}

      {result && (
        <Panel title="Resultado" className={loading ? 'opacity-60 transition-opacity' : undefined} aria-busy={loading}>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Host" value={result.host} />
            <div className="flex min-w-0 items-center gap-1 rounded-xl border border-line bg-surface-2 py-2.5 pl-3 pr-1">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">IP resuelta</p>
                <p className="truncate font-mono text-sm font-semibold text-fg" title={result.resolvedIp}>{result.resolvedIp || '—'}</p>
              </div>
              {result.resolvedIp && <CopyButton value={result.resolvedIp} label="Copiar IP resuelta" className="size-7 shrink-0" />}
            </div>
            <Stat label="Abiertos" value={<span className="text-emerald-600 dark:text-emerald-400">{openCount}</span>} />
            <Stat label="Cerrados / filtrados" value={result.results.length - openCount} />
          </div>

          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[22rem] text-sm">
              <caption className="sr-only">Estado de los puertos de {result.host}</caption>
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wider text-subtle">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">Puerto</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Servicio</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Estado</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Latencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.results.map((r) => (
                  <tr key={r.port} className={r.open ? 'bg-emerald-500/5' : undefined}>
                    <td className="px-3 py-2 font-mono font-semibold text-fg">{r.port}</td>
                    <td className="px-3 py-2 text-muted">{r.service || SERVICES[r.port] || 'Desconocido'}</td>
                    <td className="px-3 py-2">
                      {r.open ? (
                        <Badge tone="success"><span className="size-1.5 rounded-full bg-current" aria-hidden="true" /> Abierto</Badge>
                      ) : (
                        <Badge tone="neutral">Cerrado / filtrado</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-muted">
                      {typeof r.ms === 'number' ? `${Math.round(r.ms)} ms` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-start gap-2 text-xs text-subtle">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            «Cerrado / filtrado» significa que no se pudo establecer conexión en 2 s: el puerto puede estar cerrado o bloqueado por un cortafuegos.
          </p>
        </Panel>
      )}
    </ToolShell>
  )
}
