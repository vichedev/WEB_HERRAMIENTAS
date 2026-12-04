import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LoaderCircle, RefreshCw } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { api } from '@/lib/api'
import { Alert, DataList, DataRow, Panel, ToolShell } from '../_shared/ui.jsx'
import { ipVersion } from '../_shared/net.js'
import { apiErrorMessage } from '../_shared/errors.js'
import { parseUserAgent } from './ua.js'

function readBrowserInfo() {
  if (typeof window === 'undefined') return {}
  const nav = window.navigator
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const offsetMin = -new Date().getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  const offset = `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`
  const dpr = window.devicePixelRatio || 1
  return {
    userAgent: nav.userAgent,
    screen: `${window.screen.width} × ${window.screen.height}`,
    dpr: Number.isInteger(dpr) ? `${dpr}x` : `${dpr.toFixed(2)}x`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    colorDepth: window.screen.colorDepth ? `${window.screen.colorDepth} bits` : null,
    language: nav.language,
    languages: (nav.languages || []).join(', '),
    timezone: tz ? `${tz} (${offset})` : offset,
    cookies: nav.cookieEnabled ? 'Activadas' : 'Desactivadas',
    cores: nav.hardwareConcurrency ? String(nav.hardwareConcurrency) : null,
    touch: nav.maxTouchPoints > 0 ? `Sí (${nav.maxTouchPoints} puntos)` : 'No',
    theme: window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'Oscuro' : 'Claro',
  }
}

export default function MyIp() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [browser, setBrowser] = useState(() => readBrowserInfo())
  const abortRef = useRef(null)

  const load = useCallback(async () => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setLoading(true)
    setError('')
    setBrowser(readBrowserInfo())
    try {
      const res = await api.get('/utils/my-ip', { signal: ctrl.signal })
      if (!res?.ip) throw new Error('Respuesta inesperada del servidor.')
      setData(res)
    } catch (err) {
      const msg = apiErrorMessage(err, 'No se pudo obtener tu IP.')
      if (msg) setError(msg)
    } finally {
      if (abortRef.current === ctrl) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    return () => abortRef.current?.abort()
  }, [load])

  const ua = data?.userAgent || browser.userAgent || ''
  const parsed = useMemo(() => parseUserAgent(ua), [ua])
  const version = data?.ip ? ipVersion(data.ip) : null

  return (
    <ToolShell>
      <section
        aria-label="Tu dirección IP pública"
        className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5 sm:p-8"
      >
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden="true" />
        <div className="relative flex flex-col items-center gap-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-subtle">Tu dirección IP pública</p>
          <div className="flex min-h-14 max-w-full items-center justify-center gap-2">
            {loading && !data ? (
              <LoaderCircle className="size-8 animate-spin text-brand-500" aria-label="Cargando" />
            ) : data?.ip ? (
              <>
                <output className="min-w-0 break-all font-mono text-2xl font-bold tracking-tight text-fg sm:text-4xl" aria-live="polite">
                  {data.ip}
                </output>
                <CopyButton value={data.ip} label="Copiar IP" className="size-10 shrink-0" />
              </>
            ) : (
              <span className="text-2xl font-semibold text-subtle">—</span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {version && <Badge tone={version === 6 ? 'info' : 'brand'}>IPv{version}</Badge>}
            {version === 6 && <span className="text-xs text-muted">Tu conexión usa IPv6</span>}
            {version === 4 && <span className="text-xs text-muted">Tu conexión sale por IPv4</span>}
          </div>
          <Button variant="secondary" size="sm" onClick={load} disabled={loading} className="mt-1">
            <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden="true" /> Actualizar
          </Button>
        </div>
      </section>

      {error && <Alert title="No se pudo obtener tu IP">{error} La información de tu navegador sigue disponible abajo.</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Navegador y sistema">
          <DataList>
            <DataRow label="Navegador" value={[parsed.browser, parsed.browserVersion].filter(Boolean).join(' ')} mono={false} copy={false} />
            <DataRow label="Sistema operativo" value={[parsed.os, parsed.osVersion].filter(Boolean).join(' ')} mono={false} copy={false} />
            <DataRow label="Dispositivo" value={parsed.device} mono={false} copy={false} />
            <DataRow label="Idioma" value={browser.language} />
            <DataRow label="Idiomas preferidos" value={browser.languages} />
            <DataRow label="Zona horaria" value={browser.timezone} />
          </DataList>
        </Panel>
        <Panel title="Pantalla y hardware">
          <DataList>
            <DataRow label="Resolución de pantalla" value={browser.screen} copy={false} />
            <DataRow label="Densidad de píxeles" value={browser.dpr} copy={false} />
            <DataRow label="Ventana del navegador" value={browser.viewport} copy={false} />
            <DataRow label="Profundidad de color" value={browser.colorDepth} copy={false} />
            <DataRow label="Núcleos de CPU" value={browser.cores} copy={false} />
            <DataRow label="Pantalla táctil" value={browser.touch} mono={false} copy={false} />
            <DataRow label="Tema preferido" value={browser.theme} mono={false} copy={false} />
            <DataRow label="Cookies" value={browser.cookies} mono={false} copy={false} />
          </DataList>
        </Panel>
      </div>

      <Panel title="User-Agent" actions={ua && <CopyButton value={ua} label="Copiar user agent" />}>
        <p className="break-all rounded-xl border border-line bg-surface-2 p-3 font-mono text-xs leading-relaxed text-fg">
          {ua || '—'}
        </p>
        <p className="mt-2 text-xs text-subtle">
          {data?.userAgent ? 'Tal como lo recibe nuestro servidor.' : 'Leído desde tu navegador.'} Los datos de pantalla, idioma y zona horaria
          se obtienen localmente y no se envían a ningún sitio.
        </p>
      </Panel>
    </ToolShell>
  )
}
