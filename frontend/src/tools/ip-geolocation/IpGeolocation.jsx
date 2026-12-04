import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, LoaderCircle, LocateFixed, MapPin, Search } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { api } from '@/lib/api'
import { Alert, DataList, DataRow, Panel, ToolShell } from '../_shared/ui.jsx'
import { ipVersion } from '../_shared/net.js'
import { apiErrorMessage } from '../_shared/errors.js'

/** Bandera emoji a partir del código ISO 3166-1 alfa-2. */
function flagEmoji(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return ''
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
}

const fmtCoord = (n) => (typeof n === 'number' && Number.isFinite(n) ? n.toFixed(4) : null)

export default function IpGeolocation() {
  const [query, setQuery] = useState('')
  const [inputError, setInputError] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const abortRef = useRef(null)

  const lookup = useCallback(async (ipRaw) => {
    const ip = (ipRaw ?? '').trim().replace(/^\[|\]$/g, '')
    if (ip && !ipVersion(ip)) {
      setInputError('Introduce una dirección IPv4 (p. ej. 8.8.8.8) o IPv6 (p. ej. 2001:4860:4860::8888) válida.')
      return
    }
    setInputError('')
    setError('')
    setLoading(true)
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const res = await api.get('/utils/geoip', { params: { ip: ip || undefined }, signal: ctrl.signal })
      if (!res || typeof res !== 'object' || !res.ip) throw new Error('Respuesta inesperada del servidor.')
      setData(res)
    } catch (err) {
      const msg = apiErrorMessage(err, 'No se pudo obtener la geolocalización.')
      if (msg) { setError(msg); setData(null) }
    } finally {
      if (abortRef.current === ctrl) setLoading(false)
    }
  }, [])

  useEffect(() => {
    lookup('')
    return () => abortRef.current?.abort()
  }, [lookup])

  const lat = data?.latitude
  const lon = data?.longitude
  const hasCoords = typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)
  const bbox = hasCoords ? [lon - 0.08, lat - 0.05, lon + 0.08, lat + 0.05].map((n) => n.toFixed(5)).join(',') : ''
  const embedUrl = hasCoords ? `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}` : ''
  const bigUrl = hasCoords ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=11/${lat}/${lon}` : ''
  const asn = data?.asn ? (String(data.asn).toUpperCase().startsWith('AS') ? String(data.asn) : `AS${data.asn}`) : null
  const coords = hasCoords ? `${fmtCoord(lat)}, ${fmtCoord(lon)}` : null

  return (
    <ToolShell>
      <Panel>
        <form
          onSubmit={(e) => { e.preventDefault(); lookup(query) }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          noValidate
        >
          <div className="min-w-0 flex-1">
            <Label htmlFor="geo-ip">Dirección IP</Label>
            <Input
              id="geo-ip"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setInputError('') }}
              placeholder="Vacío = mi IP · p. ej. 8.8.8.8"
              spellCheck={false}
              autoComplete="off"
              inputMode="text"
              aria-invalid={!!inputError}
              aria-describedby={inputError ? 'geo-ip-error' : undefined}
              className="font-mono"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading} className="flex-1 sm:flex-none">
              {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
              Localizar
            </Button>
            <Button
              variant="secondary"
              disabled={loading}
              onClick={() => { setQuery(''); lookup('') }}
              title="Usar mi IP"
            >
              <LocateFixed className="size-4" aria-hidden="true" /> Mi IP
            </Button>
          </div>
        </form>
        {inputError && <p id="geo-ip-error" className="mt-2 text-sm text-accent-red">{inputError}</p>}
      </Panel>

      {error && <Alert title="No se pudo localizar la IP">{error}</Alert>}

      {loading && !data && (
        <div className="grid place-items-center rounded-2xl border border-line bg-surface py-16"><Spinner className="size-7" /></div>
      )}

      {data && (
        <div className={`grid gap-4 lg:grid-cols-2 ${loading ? 'opacity-60 transition-opacity' : ''}`} aria-busy={loading}>
          <Panel title="Resultado">
            <div className="mb-3 flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
              <span className="text-3xl leading-none" aria-hidden="true">{flagEmoji(data.countryCode) || '🌐'}</span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="break-all font-mono text-base font-semibold text-fg">{data.ip}</span>
                  {(data.type || ipVersion(data.ip)) && (
                    <Badge tone="info">{data.type || `IPv${ipVersion(data.ip)}`}</Badge>
                  )}
                </p>
                <p className="truncate text-sm text-muted">
                  {[data.city, data.region, data.country].filter(Boolean).join(', ') || 'Ubicación desconocida'}
                </p>
              </div>
              <CopyButton value={data.ip} label="Copiar IP" />
            </div>
            <DataList>
              <DataRow label="País" value={data.country ? `${data.country}${data.countryCode ? ` (${data.countryCode})` : ''}` : null} mono={false} />
              <DataRow label="Región" value={data.region} mono={false} />
              <DataRow label="Ciudad" value={data.city} mono={false} />
              <DataRow label="ISP" value={data.isp} mono={false} />
              <DataRow label="Organización" value={data.org} mono={false} />
              <DataRow label="ASN" value={asn} />
              <DataRow label="Zona horaria" value={data.timezone} />
              <DataRow label="Coordenadas" value={coords} />
            </DataList>
          </Panel>

          <Panel
            title="Mapa"
            actions={hasCoords && (
              <a
                href={bigUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-brand-600 hover:bg-surface-2 dark:text-brand-400"
              >
                Ver en mapa grande <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
            bodyClassName="flex flex-col"
          >
            {hasCoords ? (
              <>
                <div className="overflow-hidden rounded-xl border border-line bg-surface-2">
                  <iframe
                    key={embedUrl}
                    src={embedUrl}
                    title={`Mapa de la ubicación aproximada de ${data.ip}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="block h-72 w-full sm:h-80 lg:h-96"
                  />
                </div>
                <p className="mt-2 text-xs text-subtle">
                  La ubicación es aproximada (normalmente a nivel de ciudad o del proveedor) y no identifica una dirección exacta.
                  Mapa © colaboradores de OpenStreetMap.
                </p>
              </>
            ) : (
              <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-line-strong py-16 text-center text-sm text-muted">
                <div>
                  <MapPin className="mx-auto mb-2 size-6 text-subtle" aria-hidden="true" />
                  No hay coordenadas disponibles para esta IP.
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </ToolShell>
  )
}
