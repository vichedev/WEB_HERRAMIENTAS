// Generación y análisis de UUID (RFC 9562). Lógica pura.
import { randomBytes } from '../_shared/random.js'

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const hyphenate = (h) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`

export function uuidV4() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  const b = randomBytes(16)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  return hyphenate(hex(b))
}

// Estado para monotonicidad dentro del mismo milisegundo (RFC 9562 §6.2, método 2:
// incrementar los 74 bits aleatorios). Garantiza que un lote se ordene igual que se generó.
let lastMs = -1
let lastRand = 0n
const RAND_BITS = 74n
const RAND_MAX = (1n << RAND_BITS) - 1n

function randomRand74() {
  const b = randomBytes(10) // 80 bits → nos quedamos con 74
  let v = 0n
  for (const x of b) v = (v << 8n) | BigInt(x)
  // Deja margen para incrementos: el bit más alto a 0
  return (v >> 6n) & (RAND_MAX >> 1n)
}

/** Construye los 16 bytes de un UUIDv7 a partir de ms (48 bits) y 74 bits aleatorios. */
export function buildV7Bytes(ms, rand74) {
  const b = new Uint8Array(16)
  let t = BigInt(ms)
  for (let i = 5; i >= 0; i--) { b[i] = Number(t & 0xffn); t >>= 8n }
  const randA = Number((rand74 >> 62n) & 0xfffn) // 12 bits
  const randB = rand74 & ((1n << 62n) - 1n) // 62 bits
  b[6] = 0x70 | (randA >> 8)
  b[7] = randA & 0xff
  let rb = randB
  for (let i = 15; i >= 9; i--) { b[i] = Number(rb & 0xffn); rb >>= 8n }
  b[8] = 0x80 | Number(rb & 0x3fn)
  return b
}

export function uuidV7(now = Date.now()) {
  let ms = now
  let rand
  if (ms <= lastMs) {
    ms = lastMs
    rand = lastRand + 1n + BigInt(randomBytes(1)[0]) // incremento pequeño aleatorio
    if (rand > RAND_MAX) { ms = lastMs + 1; rand = randomRand74() }
  } else {
    rand = randomRand74()
  }
  lastMs = ms
  lastRand = rand
  return hyphenate(hex(buildV7Bytes(ms, rand)))
}

export function formatUuid(u, { upper = false, hyphens = true, braces = false } = {}) {
  let s = hyphens ? u : u.replace(/-/g, '')
  if (upper) s = s.toUpperCase()
  return braces ? `{${s}}` : s
}

const VERSION_NAMES = {
  1: 'Versión 1 (tiempo + MAC)',
  2: 'Versión 2 (DCE Security)',
  3: 'Versión 3 (nombre + MD5)',
  4: 'Versión 4 (aleatorio)',
  5: 'Versión 5 (nombre + SHA-1)',
  6: 'Versión 6 (tiempo reordenado)',
  7: 'Versión 7 (tiempo Unix + aleatorio)',
  8: 'Versión 8 (personalizado)',
}

/**
 * Analiza un UUID pegado. Acepta llaves, "urn:uuid:" y con/sin guiones.
 * Devuelve { valid, error?, canonical, version, versionName, variant, timestamp? }.
 */
export function inspectUuid(input) {
  let s = String(input ?? '').trim()
  if (!s) return null
  s = s.replace(/^urn:uuid:/i, '')
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1, -1)
  const ok = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(s)
  if (!ok) return { valid: false, error: 'No es un UUID válido (32 dígitos hexadecimales, formato 8-4-4-4-12).' }
  const h = s.replace(/-/g, '').toLowerCase()
  const canonical = hyphenate(h)
  if (h === '0'.repeat(32)) return { valid: true, canonical, version: 0, versionName: 'UUID nulo (Nil)', variant: '—' }
  if (h === 'f'.repeat(32)) return { valid: true, canonical, version: 15, versionName: 'UUID máximo (Max)', variant: '—' }

  const version = parseInt(h[12], 16)
  const v = parseInt(h[16], 16)
  let variant
  if ((v & 0x8) === 0) variant = 'NCS (reservada, obsoleta)'
  else if ((v & 0xc) === 0x8) variant = 'RFC 9562 / RFC 4122'
  else if ((v & 0xe) === 0xc) variant = 'Microsoft (reservada)'
  else variant = 'Reservada para el futuro'

  const isRfc = (v & 0xc) === 0x8
  let timestamp = null
  if (isRfc && version === 7) {
    timestamp = new Date(parseInt(h.slice(0, 12), 16))
  } else if (isRfc && (version === 1 || version === 6)) {
    // 60 bits en intervalos de 100 ns desde 1582-10-15
    const ticks = version === 1
      ? BigInt('0x' + h.slice(13, 16) + h.slice(8, 12) + h.slice(0, 8))
      : BigInt('0x' + h.slice(0, 12) + h.slice(13, 16))
    const ms = Number(ticks / 10000n) - 12219292800000
    timestamp = new Date(ms)
  }
  return {
    valid: true,
    canonical,
    version,
    versionName: isRfc ? VERSION_NAMES[version] || `Versión ${version} (desconocida)` : `Versión ${version} (variante no estándar)`,
    variant,
    timestamp: timestamp && !Number.isNaN(timestamp.getTime()) ? timestamp : null,
  }
}
