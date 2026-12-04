import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import {
  Alert, CopyTextButton, DataList, DataRow, GroupLabel, NumberField, Panel, Segmented, Toggle, ToolShell, clampInt,
} from '../_shared/ui.jsx'
import { downloadText } from '../_shared/errors.js'
import { formatUuid, inspectUuid, uuidV4, uuidV7 } from './uuid.js'

const VERSION_HELP = {
  4: 'Totalmente aleatorio (122 bits). El más usado como identificador único.',
  7: 'Marca de tiempo Unix en milisegundos + aleatorio. Se ordena cronológicamente: ideal como clave primaria en bases de datos.',
}
const MAX_VISIBLE = 100

export default function UuidGenerator() {
  const [version, setVersion] = useState(4)
  const [count, setCount] = useState(5)
  const [upper, setUpper] = useState(false)
  const [hyphens, setHyphens] = useState(true)
  const [braces, setBraces] = useState(false)
  const [raw, setRaw] = useState([])
  const [check, setCheck] = useState('')

  const generate = useCallback(() => {
    const n = clampInt(count, 1, 500)
    const fn = version === 7 ? () => uuidV7() : uuidV4
    setRaw(Array.from({ length: n }, fn))
  }, [count, version])

  useEffect(() => { generate() }, [version]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => raw.map((u) => formatUuid(u, { upper, hyphens, braces })), [raw, upper, hyphens, braces])
  const all = list.join('\n')
  const inspected = useMemo(() => inspectUuid(check), [check])

  return (
    <ToolShell>
      <Panel title="Generar">
        <div className="space-y-4">
          <div>
            <GroupLabel>Versión</GroupLabel>
            <Segmented
              label="Versión de UUID"
              value={version}
              onChange={setVersion}
              options={[{ value: 4, label: 'v4 · aleatorio' }, { value: 7, label: 'v7 · ordenable por tiempo' }]}
            />
            <p className="mt-2 text-xs text-muted">{VERSION_HELP[version]}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr] sm:items-end">
            <div>
              <Label htmlFor="uuid-count">Cantidad (1–500)</Label>
              <NumberField id="uuid-count" min={1} max={500} value={count} onChange={setCount} onKeyDown={(e) => e.key === 'Enter' && generate()} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:pb-2">
              <Toggle checked={upper} onChange={setUpper} label="Mayúsculas" />
              <Toggle checked={hyphens} onChange={setHyphens} label="Con guiones" />
              <Toggle checked={braces} onChange={setBraces} label="Entre llaves" description="{…} estilo GUID" />
            </div>
          </div>
          <Button onClick={generate} className="w-full sm:w-auto">
            <RefreshCw className="size-4" aria-hidden="true" /> Generar UUID
          </Button>
        </div>
      </Panel>

      {list.length > 0 && (
        <Panel
          title={`Resultado · ${list.length} UUID v${version}`}
          actions={
            <>
              <Button variant="secondary" size="sm" onClick={() => downloadText(`uuid-v${version}.txt`, all + '\n')}>
                <Download className="size-4" aria-hidden="true" /> .txt
              </Button>
              <CopyTextButton value={all} />
            </>
          }
        >
          {list.length === 1 ? (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 p-3">
              <code className="min-w-0 flex-1 break-all font-mono text-base font-semibold text-fg sm:text-lg">{list[0]}</code>
              <CopyButton value={list[0]} label="Copiar UUID" className="shrink-0" />
            </div>
          ) : (
            <ol className="max-h-128 divide-y divide-line overflow-auto rounded-xl border border-line bg-surface-2">
              {list.slice(0, MAX_VISIBLE).map((u, i) => (
                <li key={`${i}-${u}`} className="flex items-center gap-2 px-3 py-1.5">
                  <span className="w-8 shrink-0 text-right font-mono text-xs text-subtle">{i + 1}</span>
                  <code className="min-w-0 flex-1 break-all font-mono text-[13px] text-fg">{u}</code>
                  <CopyButton value={u} label={`Copiar UUID ${i + 1}`} className="size-7 shrink-0" />
                </li>
              ))}
            </ol>
          )}
          {list.length > MAX_VISIBLE && (
            <p className="mt-2 text-xs text-muted">
              Se muestran {MAX_VISIBLE} de {list.length}. Usa «Copiar todo» o descarga el .txt para obtenerlos todos.
            </p>
          )}
        </Panel>
      )}

      <Panel title="Validar e identificar un UUID">
        <Label htmlFor="uuid-check" className="sr-only">UUID a validar</Label>
        <Input
          id="uuid-check"
          value={check}
          onChange={(e) => setCheck(e.target.value)}
          placeholder="Pega un UUID: 550e8400-e29b-41d4-a716-446655440000"
          spellCheck={false}
          autoComplete="off"
          className="font-mono"
          aria-invalid={inspected ? !inspected.valid : undefined}
        />
        <div className="mt-3" aria-live="polite">
          {!inspected ? (
            <p className="text-xs text-muted">Admite mayúsculas, sin guiones, entre llaves o con el prefijo urn:uuid:.</p>
          ) : !inspected.valid ? (
            <Alert title="UUID no válido">{inspected.error}</Alert>
          ) : (
            <div className="rounded-xl border border-line bg-surface-2 px-3">
              <DataList>
                <DataRow label="Estado" copy={false} value="valid">
                  <Badge tone="success">Válido</Badge>
                </DataRow>
                <DataRow label="Versión" value={inspected.versionName} mono={false} copy={false} />
                <DataRow label="Variante" value={inspected.variant} mono={false} copy={false} />
                <DataRow label="Forma canónica" value={inspected.canonical} />
                {inspected.timestamp && (
                  <DataRow
                    label="Fecha de creación"
                    value={inspected.timestamp.toISOString()}
                    hint={inspected.timestamp.toLocaleString('es-ES')}
                  />
                )}
              </DataList>
            </div>
          )}
        </div>
      </Panel>

      {version === 4 && typeof globalThis.crypto?.randomUUID !== 'function' && (
        <Alert tone="info">Tu navegador no ofrece crypto.randomUUID en esta página; se usa crypto.getRandomValues con el mismo resultado.</Alert>
      )}
    </ToolShell>
  )
}
