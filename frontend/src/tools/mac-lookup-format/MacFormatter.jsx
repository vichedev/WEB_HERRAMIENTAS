import { useMemo, useState } from 'react'
import { Dices } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Input, Label } from '@/components/ui/Input'
import { Alert, DataList, DataRow, Panel, Toggle, ToolShell } from '../_shared/ui.jsx'
import { formatMac, macInfo, parseMac, randomMac } from './mac.js'

function Flag({ title, value, yes, no, help }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">{title}</p>
      <p className="mt-1">
        <Badge tone={value ? 'brand' : 'neutral'}>{value ? yes : no}</Badge>
      </p>
      <p className="mt-1.5 text-xs text-muted">{help}</p>
    </div>
  )
}

export default function MacFormatter() {
  const [input, setInput] = useState('00:1A:2B:3C:4D:5E')
  const [localAdmin, setLocalAdmin] = useState(true)

  const parsed = useMemo(() => (input.trim() ? parseMac(input) : null), [input])
  const ok = parsed && !parsed.error
  const formats = ok ? formatMac(parsed.hex) : null
  const info = ok ? macInfo(parsed.bytes) : null

  return (
    <ToolShell>
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Label htmlFor="mac-input">Dirección MAC (cualquier formato)</Label>
            <Input
              id="mac-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="AA:BB:CC:DD:EE:FF, aa-bb-cc-dd-ee-ff, aabb.ccdd.eeff…"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              aria-invalid={!!parsed?.error}
              className="font-mono"
            />
          </div>
          <Button onClick={() => setInput(formatMac(randomMac({ local: localAdmin })).colonUpper)}>
            <Dices className="size-4" aria-hidden="true" /> Generar MAC aleatoria
          </Button>
        </div>
        <Toggle
          className="mt-3"
          checked={localAdmin}
          onChange={setLocalAdmin}
          label="Administrada localmente (recomendado)"
          description="Activa el bit U/L para no chocar con MAC reales de fabricantes. Siempre se genera unicast."
        />
      </Panel>

      {parsed?.error && <Alert title="MAC no válida">{parsed.error}</Alert>}

      {ok && (
        <>
          <Panel title="Formatos">
            <DataList>
              <DataRow label="Dos puntos (IEEE)" value={formats.colonUpper} />
              <DataRow label="Dos puntos, minúsculas" value={formats.colonLower} />
              <DataRow label="Guiones (Windows)" value={formats.hyphenLower} />
              <DataRow label="Guiones, mayúsculas" value={formats.hyphenUpper} />
              <DataRow label="Puntos (Cisco)" value={formats.cisco} />
              <DataRow label="Sin separadores" value={formats.bare} />
              <DataRow label="EUI-64 modificado" value={info.eui64} hint="ID de interfaz IPv6 (SLAAC)" />
            </DataList>
          </Panel>

          <Panel title="Análisis">
            {(info.broadcast || info.zero) && (
              <Alert tone="info" className="mb-3">
                {info.broadcast ? 'Esta es la dirección de difusión (broadcast) FF:FF:FF:FF:FF:FF.' : 'Dirección nula: no es una MAC válida para un dispositivo.'}
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Flag
                title="Bit I/G (individual / grupo)"
                value={info.multicast}
                yes="Multicast"
                no="Unicast"
                help={info.multicast ? 'El bit menos significativo del primer octeto es 1: dirección de grupo.' : 'El bit menos significativo del primer octeto es 0: un único dispositivo.'}
              />
              <Flag
                title="Bit U/L (universal / local)"
                value={info.local}
                yes="Administrada localmente"
                no="Universal (OUI del fabricante)"
                help={info.local ? 'El segundo bit es 1: asignada por software (MAC aleatoria, VM, contenedor…).' : 'El segundo bit es 0: asignada de fábrica por el IEEE.'}
              />
            </div>
            <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3.5">
              <p className="mb-2 text-xs text-muted">Partes de la dirección</p>
              <p className="flex flex-wrap items-center gap-x-1 font-mono text-lg font-semibold">
                <span className="text-brand-600 dark:text-brand-400">{info.oui}</span>
                <span className="text-subtle">:</span>
                <span className="text-accent-blue">{info.nic}</span>
              </p>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <span><span className="mr-1 inline-block size-2 rounded-full bg-brand-500 align-middle" />OUI (identificador del fabricante)</span>
                <span><span className="mr-1 inline-block size-2 rounded-full bg-accent-blue align-middle" />Específico del dispositivo</span>
              </p>
              <p className="mt-3 text-xs text-muted">
                Primer octeto en binario:{' '}
                <span className="font-mono text-fg">
                  {info.firstOctetBinary.slice(0, 6)}
                  <span className="rounded bg-accent-blue/15 px-0.5 text-accent-blue" title="Bit U/L">{info.firstOctetBinary[6]}</span>
                  <span className="rounded bg-brand-500/15 px-0.5 text-brand-600 dark:text-brand-400" title="Bit I/G">{info.firstOctetBinary[7]}</span>
                </span>
              </p>
            </div>
            <p className="mt-3 text-xs text-subtle">
              Esta herramienta no consulta bases de datos de fabricantes: el OUI se muestra para que puedas buscarlo en el registro público del IEEE.
              {info.local && ' En direcciones administradas localmente el OUI no corresponde a ningún fabricante.'}
            </p>
          </Panel>
        </>
      )}
    </ToolShell>
  )
}
