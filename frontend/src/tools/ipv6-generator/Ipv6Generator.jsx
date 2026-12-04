import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw, Shuffle } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import { Alert, CopyTextButton, GroupLabel, NumberField, Panel, Segmented, Toggle, ToolShell, clampInt } from '../_shared/ui.jsx'
import { generateIPv6, parseIPv6Prefix, IPV6_TYPES } from '../_shared/net.js'
import { downloadText } from '../_shared/errors.js'

const TYPE_OPTIONS = [
  { value: 'global', label: 'Global', title: IPV6_TYPES.global.label },
  { value: 'ula', label: 'Local única', title: IPV6_TYPES.ula.label },
  { value: 'linklocal', label: 'Enlace local', title: IPV6_TYPES.linklocal.label },
  { value: 'custom', label: 'Personalizado', title: IPV6_TYPES.custom.label },
]

const TYPE_HELP = {
  global: 'Direcciones enrutables en Internet dentro de 2000::/3.',
  ula: 'Rango privado fd00::/8 (RFC 4193). Se genera un Global ID aleatorio de 40 bits por lote, como un sitio real.',
  linklocal: 'Válidas solo en el segmento local (fe80::/64) con identificador de interfaz aleatorio.',
  custom: 'Genera direcciones aleatorias dentro de tu propio prefijo.',
}

export default function Ipv6Generator() {
  const [type, setType] = useState('global')
  const [count, setCount] = useState(10)
  const [customPrefix, setCustomPrefix] = useState('2001:db8::/32')
  const [compress, setCompress] = useState(true)
  const [upper, setUpper] = useState(false)
  const [result, setResult] = useState({ addresses: [], prefix: '' })
  const [error, setError] = useState('')

  const custom = useMemo(() => parseIPv6Prefix(customPrefix), [customPrefix])

  const generate = useCallback(() => {
    if (type === 'custom' && custom.error) {
      setError(custom.error)
      setResult({ addresses: [], prefix: '' })
      return
    }
    setError('')
    setResult(generateIPv6(type, clampInt(count, 1, 100), { compress, upper, custom }))
  }, [type, count, compress, upper, custom])

  // Regenera automáticamente al cambiar opciones (es instantáneo y local).
  useEffect(() => { generate() }, [type, compress, upper]) // eslint-disable-line react-hooks/exhaustive-deps

  const all = result.addresses.join('\n')

  return (
    <ToolShell>
      <Panel title="Opciones">
        <div className="space-y-4">
          <div>
            <GroupLabel>Tipo de dirección</GroupLabel>
            <Segmented label="Tipo de dirección" value={type} onChange={setType} options={TYPE_OPTIONS} />
            <p className="mt-2 text-xs text-muted">{TYPE_HELP[type]}</p>
          </div>

          {type === 'custom' && (
            <div>
              <Label htmlFor="ipv6-prefix">Prefijo (dirección/longitud)</Label>
              <Input
                id="ipv6-prefix"
                value={customPrefix}
                onChange={(e) => setCustomPrefix(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && generate()}
                placeholder="2001:db8::/32"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!!custom.error}
                className="font-mono"
              />
              {custom.error ? (
                <p className="mt-1.5 text-xs text-accent-red">{custom.error}</p>
              ) : custom.hadHostBits ? (
                <p className="mt-1.5 text-xs text-muted">
                  Se usarán solo los bits de red: <span className="font-mono text-fg">{custom.normalized}</span>
                </p>
              ) : null}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-[10rem_1fr] sm:items-end">
            <div>
              <Label htmlFor="ipv6-count">Cantidad (1–100)</Label>
              <NumberField id="ipv6-count" min={1} max={100} value={count} onChange={setCount} onKeyDown={(e) => e.key === 'Enter' && generate()} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:pb-2">
              <Toggle checked={compress} onChange={setCompress} label="Formato comprimido" description={compress ? 'p. ej. 2001:db8::1' : 'p. ej. 2001:0db8:0000:…:0001'} />
              <Toggle checked={upper} onChange={setUpper} label="Mayúsculas" />
            </div>
          </div>

          <Button onClick={generate} className="w-full sm:w-auto">
            <Shuffle className="size-4" aria-hidden="true" /> Generar direcciones
          </Button>
        </div>
      </Panel>

      {error && <Alert title="Prefijo no válido">{error}</Alert>}

      {result.addresses.length > 0 && (
        <Panel
          title={`Resultado · ${result.addresses.length} ${result.addresses.length === 1 ? 'dirección' : 'direcciones'}`}
          actions={
            <>
              <Button variant="ghost" size="sm" onClick={generate} aria-label="Regenerar">
                <RefreshCw className="size-4" aria-hidden="true" /> <span className="hidden sm:inline">Regenerar</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => downloadText('direcciones-ipv6.txt', all + '\n')}>
                <Download className="size-4" aria-hidden="true" /> .txt
              </Button>
              <CopyTextButton value={all} />
            </>
          }
        >
          <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            Prefijo usado <Badge tone="neutral" className="font-mono">{result.prefix}</Badge>
          </p>
          <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-2">
            {result.addresses.map((a, i) => (
              <li key={`${i}-${a}`} className="flex items-center gap-2 px-3 py-1.5">
                <span className="w-7 shrink-0 text-right font-mono text-xs text-subtle">{i + 1}</span>
                <code className="min-w-0 flex-1 break-all font-mono text-[13px] text-fg">{a}</code>
                <CopyButton value={a} label={`Copiar dirección ${i + 1}`} className="size-7 shrink-0" />
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </ToolShell>
  )
}

