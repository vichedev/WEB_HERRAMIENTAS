import { useMemo, useState } from 'react'
import Badge from '@/components/ui/Badge'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label, Select } from '@/components/ui/Input'
import { Alert, DataList, DataRow, Panel, Stat, ToolShell } from '../_shared/ui.jsx'
import { intToIpv4 } from '../_shared/net.js'
import { calcSubnet, maskFromPrefix, parseSubnetInput, splitSubnet } from './subnet.js'

const PREFIXES = Array.from({ length: 33 }, (_, p) => p)
const fmt = (n) => n.toLocaleString('es-ES')

/** Representación binaria con los bits de red y de host coloreados. */
function BinaryBits({ dotted, prefix, label }) {
  let bit = 0
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-muted">{label}</p>
      <p className="break-all font-mono text-[13px] leading-relaxed tracking-wide sm:text-sm" aria-label={`${label}: ${dotted}`}>
        {[...dotted].map((ch, i) => {
          if (ch === '.') return <span key={i} className="text-subtle">.</span>
          const isNet = bit++ < prefix
          return (
            <span key={i} className={isNet ? 'text-brand-600 dark:text-brand-400' : 'text-accent-blue'}>
              {ch}
            </span>
          )
        })}
      </p>
    </div>
  )
}

export default function SubnetCalculator() {
  const [text, setText] = useState('192.168.1.10/24')
  const [prefixSel, setPrefixSel] = useState(24)
  const [splitTo, setSplitTo] = useState(26)

  const parsed = useMemo(() => parseSubnetInput(text, prefixSel), [text, prefixSel])
  const info = useMemo(() => (parsed.error ? null : calcSubnet(parsed.ip, parsed.prefix)), [parsed])
  const hasInlinePrefix = /[/\s]\s*\S/.test(text.trim())

  // Si el usuario escribe /x en el texto, sincroniza el selector.
  const onText = (v) => {
    setText(v)
    const p = parseSubnetInput(v, prefixSel)
    if (!p.error && p.prefix !== prefixSel) setPrefixSel(p.prefix)
  }
  // Si cambia el selector, reescribe el sufijo del texto.
  const onPrefix = (p) => {
    setPrefixSel(p)
    const ip = text.trim().split(/[\s/]+/)[0]
    setText(`${ip}/${p}`)
    if (splitTo < p) setSplitTo(Math.min(32, p + 2))
  }

  const effectiveSplit = info ? Math.min(32, Math.max(info.prefix + 1, splitTo)) : splitTo
  const split = useMemo(
    () => (info ? splitSubnet(info.networkInt, info.prefix, effectiveSplit, 256) : null),
    [info, effectiveSplit],
  )
  const containing = info && info.prefix < 32 ? calcSubnet(parsed.ip, effectiveSplit).cidr : null

  return (
    <ToolShell>
      <Panel>
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem_12rem]">
          <div className="min-w-0">
            <Label htmlFor="sn-ip">Dirección IPv4 (admite CIDR)</Label>
            <Input
              id="sn-ip"
              value={text}
              onChange={(e) => onText(e.target.value)}
              placeholder="192.168.1.10/24"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!!parsed.error}
              aria-describedby="sn-ip-help"
              className="font-mono"
            />
          </div>
          <div>
            <Label htmlFor="sn-prefix">Prefijo</Label>
            <Select id="sn-prefix" value={parsed.prefix ?? prefixSel} onChange={(e) => onPrefix(Number(e.target.value))} className="font-mono">
              {PREFIXES.map((p) => <option key={p} value={p}>/{p}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="sn-mask">Máscara</Label>
            <Select id="sn-mask" value={parsed.prefix ?? prefixSel} onChange={(e) => onPrefix(Number(e.target.value))} className="font-mono">
              {PREFIXES.map((p) => <option key={p} value={p}>{intToIpv4(maskFromPrefix(p))}</option>)}
            </Select>
          </div>
        </div>
        <p id="sn-ip-help" className="mt-2 text-xs text-muted">
          Escribe <span className="font-mono">IP/prefijo</span>, <span className="font-mono">IP máscara</span> (p. ej. 10.0.0.1 255.255.0.0) o solo la IP y elige el prefijo.
          {hasInlinePrefix ? '' : ' Se usará el prefijo seleccionado.'}
        </p>
      </Panel>

      {parsed.error && <Alert title="Entrada no válida">{parsed.error}</Alert>}

      {info && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Red" value={info.cidr} />
            <Stat label="Hosts útiles" value={fmt(info.usable)} />
            <Stat label="Direcciones" value={fmt(info.total)} />
            <Stat label="Clase" value={info.ipClass} mono={false} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Detalles de la subred">
              <DataList>
                <DataRow label="Dirección IP" value={info.ip} />
                <DataRow label="Dirección de red" value={info.network} />
                <DataRow label="Difusión (broadcast)" value={info.broadcast} />
                <DataRow label="Primer host" value={info.firstHost} />
                <DataRow label="Último host" value={info.lastHost} />
                <DataRow label="Rango de hosts" value={`${info.firstHost} – ${info.lastHost}`} />
                <DataRow label="Hosts útiles" value={fmt(info.usable)} copy={false}
                  hint={info.prefix === 31 ? 'enlace punto a punto (RFC 3021)' : info.prefix === 32 ? 'host único' : null} />
              </DataList>
            </Panel>
            <Panel title="Máscara y tipo">
              <DataList>
                <DataRow label="Máscara de red" value={info.netmask} />
                <DataRow label="Comodín (wildcard)" value={info.wildcard} />
                <DataRow label="Notación CIDR" value={`/${info.prefix}`} />
                <DataRow label="IP en hexadecimal" value={info.hexIp} />
                <DataRow label="Clase" value={info.ipClass} mono={false} copy={false} />
                <DataRow label="Tipo" copy={false} value={info.scope.label}>
                  <span className="inline-flex flex-wrap items-center justify-end gap-1.5 font-sans">
                    <Badge tone={info.scope.scope === 'public' ? 'success' : info.scope.scope === 'private' ? 'info' : 'neutral'}>
                      {info.scope.scope === 'public' ? 'Pública' : info.scope.scope === 'private' ? 'Privada' : 'Especial'}
                    </Badge>
                    {info.scope.scope !== 'public' && <span className="text-xs text-muted">{info.scope.label}</span>}
                  </span>
                </DataRow>
              </DataList>
            </Panel>
          </div>

          <Panel title="Representación binaria">
            <div className="space-y-3 rounded-xl border border-line bg-surface-2 p-3.5">
              <BinaryBits label="Dirección IP" dotted={info.ipBinary} prefix={info.prefix} />
              <BinaryBits label="Máscara" dotted={info.maskBinary} prefix={info.prefix} />
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span><span className="mr-1 inline-block size-2 rounded-full bg-brand-500 align-middle" />{info.prefix} bits de red</span>
              <span><span className="mr-1 inline-block size-2 rounded-full bg-accent-blue align-middle" />{32 - info.prefix} bits de host</span>
            </p>
          </Panel>

          <Panel
            title="Dividir en subredes"
            actions={split?.rows.length > 0 && (
              <CopyButton
                value={split.rows.map((r) => `${r.cidr}\t${r.first} - ${r.last}\t${r.broadcast}`).join('\n')}
                label="Copiar tabla de subredes"
              />
            )}
          >
            {info.prefix >= 32 ? (
              <p className="text-sm text-muted">Una red /32 no se puede dividir más.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <Label htmlFor="sn-split">Nuevo prefijo</Label>
                    <Select id="sn-split" value={effectiveSplit} onChange={(e) => setSplitTo(Number(e.target.value))} className="w-40 font-mono">
                      {PREFIXES.filter((p) => p > info.prefix).map((p) => (
                        <option key={p} value={p}>/{p} ({fmt(2 ** (p - info.prefix))} redes)</option>
                      ))}
                    </Select>
                  </div>
                  <p className="pb-2 text-sm text-muted">
                    <span className="font-mono text-fg">{info.cidr}</span> → {fmt(split.count)} subred{split.count === 1 ? '' : 'es'} /{effectiveSplit} de{' '}
                    {fmt(2 ** (32 - effectiveSplit))} direcciones
                  </p>
                </div>
                {split.rows.length > 0 && (
                  <div className="mt-3 max-h-112 overflow-auto rounded-xl border border-line">
                    <table className="w-full min-w-[34rem] text-sm">
                      <caption className="sr-only">Subredes resultantes</caption>
                      <thead className="sticky top-0 bg-surface-2 text-left text-xs uppercase tracking-wider text-subtle">
                        <tr>
                          <th scope="col" className="px-3 py-2 font-semibold">#</th>
                          <th scope="col" className="px-3 py-2 font-semibold">Subred</th>
                          <th scope="col" className="px-3 py-2 font-semibold">Rango de hosts</th>
                          <th scope="col" className="px-3 py-2 font-semibold">Broadcast</th>
                          <th scope="col" className="px-3 py-2 text-right font-semibold">Hosts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line font-mono text-[13px]">
                        {split.rows.map((r) => (
                          <tr key={r.cidr} className={r.cidr === containing ? 'bg-brand-500/10' : undefined} aria-current={r.cidr === containing ? 'true' : undefined}>
                            <td className="px-3 py-1.5 text-subtle">{r.index}</td>
                            <td className="px-3 py-1.5 text-fg">{r.cidr}</td>
                            <td className="px-3 py-1.5 text-muted">{r.first} – {r.last}</td>
                            <td className="px-3 py-1.5 text-muted">{r.broadcast}</td>
                            <td className="px-3 py-1.5 text-right text-muted">{fmt(r.usable)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {containing && (
                  <p className="mt-2 text-xs text-muted">Resaltada la subred que contiene <span className="font-mono text-fg">{info.ip}</span>: <span className="font-mono text-fg">{containing}</span>.</p>
                )}
                {split.truncated && (
                  <p className="mt-2 text-xs text-muted">Se muestran las primeras 256 de {fmt(split.count)} subredes.</p>
                )}
              </>
            )}
          </Panel>
        </>
      )}
    </ToolShell>
  )
}
