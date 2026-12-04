import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Button from '@/components/ui/Button'
import CopyButton from '@/components/ui/CopyButton'
import { Input, Label } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import { Alert, CopyTextButton, GroupLabel, NumberField, Panel, Segmented, Toggle, ToolShell, clampInt } from '../_shared/ui.jsx'
import {
  buildPools, crackTime, generatePassphrase, generatePassword, passphraseEntropy, passwordEntropy, strengthOf,
} from './password.js'
import { WORDS } from './wordlist.js'

const METER = [
  'bg-accent-red',
  'bg-brand-500',
  'bg-accent-amber',
  'bg-emerald-500',
  'bg-emerald-500',
]
const LABEL_COLOR = [
  'text-accent-red',
  'text-brand-600 dark:text-brand-400',
  'text-amber-600 dark:text-accent-amber',
  'text-emerald-600 dark:text-emerald-400',
  'text-emerald-600 dark:text-emerald-400',
]

function StrengthMeter({ bits }) {
  const s = strengthOf(bits)
  const pct = Math.min(100, Math.max(4, (bits / 128) * 100))
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={cn('text-sm font-semibold', LABEL_COLOR[s.level])}>{s.label}</p>
        <p className="font-mono text-xs text-muted">≈ {Math.round(bits)} bits de entropía</p>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2 ring-1 ring-line"
        role="meter"
        aria-label="Fortaleza"
        aria-valuemin={0}
        aria-valuemax={128}
        aria-valuenow={Math.round(bits)}
        aria-valuetext={`${s.label}, ${Math.round(bits)} bits`}
      >
        <div className={cn('h-full rounded-full transition-all duration-300', METER[s.level])} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">
        Tiempo estimado para romperla por fuerza bruta (10<sup>10</sup> intentos/s): <span className="font-medium text-fg">{crackTime(bits)}</span>
      </p>
    </div>
  )
}

export default function PasswordGenerator() {
  const [mode, setMode] = useState('password')
  const [length, setLength] = useState(20)
  const [sets, setSets] = useState({ upper: true, lower: true, digits: true, symbols: true })
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false)
  const [count, setCount] = useState(5)
  const [words, setWords] = useState(5)
  const [separator, setSeparator] = useState('-')
  const [capitalize, setCapitalize] = useState(true)
  const [addNumber, setAddNumber] = useState(true)
  const [list, setList] = useState([])

  const opts = useMemo(() => ({ ...sets, excludeAmbiguous }), [sets, excludeAmbiguous])
  const noSets = mode === 'password' && buildPools(opts).length === 0
  const n = clampInt(count, 1, 20)
  const w = clampInt(words, 3, 12)

  const generate = useCallback(() => {
    if (mode === 'password') {
      if (buildPools(opts).length === 0) { setList([]); return }
      setList(Array.from({ length: n }, () => generatePassword(length, opts)))
    } else {
      setList(Array.from({ length: n }, () => generatePassphrase({ words: w, separator, capitalize, addNumber })))
    }
  }, [mode, opts, length, n, w, separator, capitalize, addNumber])

  useEffect(() => { generate() }, [generate])

  const bits = mode === 'password' ? passwordEntropy(length, opts) : passphraseEntropy({ words: w, addNumber })
  const poolSize = buildPools(opts).join('').length

  const setToggle = (k) => (v) => setSets((s) => ({ ...s, [k]: v }))

  return (
    <ToolShell>
      <Panel>
        <div className="space-y-5">
          <Segmented
            label="Tipo"
            value={mode}
            onChange={setMode}
            options={[{ value: 'password', label: 'Contraseña' }, { value: 'passphrase', label: 'Frase de paso' }]}
          />

          {mode === 'password' ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="pw-length" className="text-sm font-medium text-fg">Longitud</label>
                  <span className="rounded-lg bg-surface-2 px-2 py-0.5 font-mono text-sm font-semibold text-fg ring-1 ring-line">{length}</span>
                </div>
                <input
                  id="pw-length"
                  type="range"
                  min={4}
                  max={128}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  className="mt-3 w-full cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between font-mono text-[11px] text-subtle"><span>4</span><span>128</span></div>
              </div>
              <div>
                <GroupLabel>Caracteres</GroupLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Toggle checked={sets.upper} onChange={setToggle('upper')} label="Mayúsculas" description="A–Z" />
                  <Toggle checked={sets.lower} onChange={setToggle('lower')} label="Minúsculas" description="a–z" />
                  <Toggle checked={sets.digits} onChange={setToggle('digits')} label="Números" description="0–9" />
                  <Toggle checked={sets.symbols} onChange={setToggle('symbols')} label="Símbolos" description="!@#$%^&*…" />
                  <Toggle checked={excludeAmbiguous} onChange={setExcludeAmbiguous} label="Excluir ambiguos" description="Evita I, l, 1, O y 0" />
                </div>
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pp-words">Número de palabras (3–12)</Label>
                <NumberField id="pp-words" min={3} max={12} value={words} onChange={setWords} />
              </div>
              <div>
                <Label htmlFor="pp-sep">Separador</Label>
                <Input id="pp-sep" value={separator} maxLength={3} onChange={(e) => setSeparator(e.target.value)} className="font-mono" placeholder="(ninguno)" />
              </div>
              <Toggle checked={capitalize} onChange={setCapitalize} label="Mayúscula inicial" description="Ejemplo: Luna-Cometa" />
              <Toggle checked={addNumber} onChange={setAddNumber} label="Añadir número" description="Añade un número (0–99) a una palabra" />
              <p className="text-xs text-muted sm:col-span-2">Lista de {WORDS.length} palabras en español sin tildes, fáciles de recordar y teclear.</p>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:w-40">
              <Label htmlFor="pw-count">Cantidad (1–20)</Label>
              <NumberField id="pw-count" min={1} max={20} value={count} onChange={setCount} />
            </div>
            <Button onClick={generate} disabled={noSets} className="sm:ml-auto">
              <RefreshCw className="size-4" aria-hidden="true" /> Generar
            </Button>
          </div>
        </div>
      </Panel>

      {noSets ? (
        <Alert tone="warning" title="Sin caracteres">Activa al menos un tipo de carácter para generar contraseñas.</Alert>
      ) : (
        <>
          <Panel title="Fortaleza">
            <StrengthMeter bits={bits} />
            <p className="mt-2 text-xs text-subtle">
              {mode === 'password'
                ? `Cálculo: ${length} × log₂(${poolSize}) bits. Generadas con crypto.getRandomValues y muestreo por rechazo (sin sesgo).`
                : `Cálculo: ${w} × log₂(${WORDS.length})${addNumber ? ' + número' : ''} bits, suponiendo que el atacante conoce la lista de palabras.`}
            </p>
          </Panel>

          <Panel
            title={mode === 'password' ? 'Contraseñas generadas' : 'Frases generadas'}
            actions={list.length > 1 && <CopyTextButton value={list.join('\n')} />}
          >
            <ul className="space-y-2">
              {list.map((p, i) => (
                <li key={`${i}-${p}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 py-1.5 pl-3 pr-1.5">
                  <code className="min-w-0 flex-1 break-all font-mono text-[15px] text-fg">{p}</code>
                  <CopyButton value={p} label={`Copiar ${mode === 'password' ? 'contraseña' : 'frase'} ${i + 1}`} className="shrink-0" />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-subtle">Se generan en tu navegador; nunca se envían a ningún servidor.</p>
          </Panel>
        </>
      )}
    </ToolShell>
  )
}
