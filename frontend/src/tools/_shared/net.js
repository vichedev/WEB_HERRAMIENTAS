// Utilidades de direcciones IP (IPv4 / IPv6). Lógica pura, importable desde Node.
import { randomBigInt } from './random.js'

const IPV4_RE = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

export function isIPv4(s) {
  return typeof s === 'string' && IPV4_RE.test(s.trim())
}

/** IPv4 "a.b.c.d" → entero sin signo de 32 bits, o null si no es válida. */
export function ipv4ToInt(s) {
  if (!isIPv4(s)) return null
  return s.trim().split('.').reduce((acc, o) => ((acc << 8) | Number(o)) >>> 0, 0) >>> 0
}

export function intToIpv4(n) {
  n >>>= 0
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')
}

const MAX128 = (1n << 128n) - 1n

/**
 * Parsea una IPv6 (con "::" y opcionalmente IPv4 embebida al final) a BigInt de 128 bits.
 * No acepta zona (%eth0) ni corchetes. Devuelve null si no es válida.
 */
export function parseIPv6(input) {
  if (typeof input !== 'string') return null
  let s = input.trim()
  if (!s || /[^0-9a-fA-F:.]/.test(s)) return null

  // IPv4 embebida al final (p. ej. ::ffff:192.0.2.1) → se reescribe como dos grupos hex
  if (s.includes('.')) {
    const idx = s.lastIndexOf(':')
    if (idx < 0) return null
    const v4 = ipv4ToInt(s.slice(idx + 1))
    if (v4 === null) return null
    s = `${s.slice(0, idx + 1)}${(v4 >>> 16).toString(16)}:${(v4 & 0xffff).toString(16)}`
  }

  const dbl = s.split('::')
  if (dbl.length > 2) return null
  const parseGroups = (part) => {
    if (part === '') return []
    const groups = part.split(':')
    const out = []
    for (const g of groups) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null
      out.push(parseInt(g, 16))
    }
    return out
  }

  let words
  if (dbl.length === 2) {
    const head = parseGroups(dbl[0])
    const tail = parseGroups(dbl[1])
    if (!head || !tail) return null
    const missing = 8 - head.length - tail.length
    if (missing < 1) return null // "::" debe representar al menos un grupo
    words = [...head, ...new Array(missing).fill(0), ...tail]
  } else {
    const groups = parseGroups(s)
    if (!groups) return null
    words = groups
    if (words.length !== 8) return null
  }
  let v = 0n
  for (const w of words) v = (v << 16n) | BigInt(w)
  return v
}

export function isIPv6(s) {
  return parseIPv6(s) !== null
}

export function ipVersion(s) {
  if (isIPv4(s)) return 4
  if (isIPv6(s)) return 6
  return null
}

function toWords(v) {
  const words = []
  for (let i = 7; i >= 0; i--) words.push(Number((v >> BigInt(i * 16)) & 0xffffn))
  return words
}

/**
 * Formatea un BigInt de 128 bits como IPv6.
 * compress=true sigue RFC 5952 (sin ceros a la izquierda, "::" en la racha más larga de >=2 grupos a cero).
 */
export function formatIPv6(v, { compress = true, upper = false } = {}) {
  const words = toWords(v & MAX128)
  let out
  if (!compress) {
    out = words.map((w) => w.toString(16).padStart(4, '0')).join(':')
  } else {
    let bestStart = -1, bestLen = 0
    for (let i = 0; i < 8; ) {
      if (words[i] !== 0) { i++; continue }
      let j = i
      while (j < 8 && words[j] === 0) j++
      if (j - i > bestLen) { bestStart = i; bestLen = j - i }
      i = j
    }
    const hex = words.map((w) => w.toString(16))
    if (bestLen >= 2) {
      const head = hex.slice(0, bestStart).join(':')
      const tail = hex.slice(bestStart + bestLen).join(':')
      out = `${head}::${tail}`
    } else {
      out = hex.join(':')
    }
  }
  return upper ? out.toUpperCase() : out
}

/**
 * Parsea un prefijo "2001:db8::/32". Devuelve { value, length, normalized, hadHostBits } o { error }.
 */
export function parseIPv6Prefix(input) {
  const s = (input || '').trim()
  const m = s.match(/^([^/]+)\/(\d{1,3})$/)
  if (!m) return { error: 'Usa el formato dirección/longitud, por ejemplo 2001:db8::/32.' }
  const addr = parseIPv6(m[1])
  if (addr === null) return { error: 'La dirección del prefijo no es una IPv6 válida.' }
  const length = Number(m[2])
  if (length < 0 || length > 128) return { error: 'La longitud del prefijo debe estar entre 0 y 128.' }
  const mask = length === 0 ? 0n : (MAX128 >> BigInt(128 - length)) << BigInt(128 - length)
  const value = addr & mask
  return {
    value,
    length,
    hadHostBits: value !== addr,
    normalized: `${formatIPv6(value)}/${length}`,
  }
}

/** Dirección aleatoria dentro del prefijo (value/length). */
export function randomInPrefix(value, length) {
  const hostBits = 128 - length
  if (hostBits <= 0) return value & MAX128
  const host = randomBigInt(hostBits)
  const mask = (1n << BigInt(hostBits)) - 1n
  return ((value & ~mask) | host) & MAX128
}

export const IPV6_TYPES = {
  global: { label: 'Unicast global (2000::/3)', prefix: '2000::/3' },
  ula: { label: 'Local única (fd00::/8)', prefix: 'fd00::/8' },
  linklocal: { label: 'Enlace local (fe80::/64)', prefix: 'fe80::/64' },
  custom: { label: 'Prefijo personalizado', prefix: null },
}

/** Genera un prefijo ULA /48 con Global ID aleatorio de 40 bits (RFC 4193). */
export function randomUlaPrefix() {
  const globalId = randomBigInt(40)
  return (0xfdn << 120n) | (globalId << 80n)
}

/**
 * Genera `count` direcciones IPv6 según el tipo.
 * Para ULA se usa un único Global ID por lote (como haría un sitio real) y subred + interfaz aleatorias.
 */
export function generateIPv6(type, count, { compress = true, upper = false, custom = null, ulaPrefix = null } = {}) {
  let value, length
  if (type === 'global') { value = 0x2n << 124n; length = 3 }
  else if (type === 'ula') { value = ulaPrefix ?? randomUlaPrefix(); length = 48 }
  else if (type === 'linklocal') { value = 0xfe80n << 112n; length = 64 }
  else if (type === 'custom') {
    if (!custom || custom.error) throw new Error(custom?.error || 'Prefijo no válido')
    value = custom.value; length = custom.length
  } else throw new Error('Tipo desconocido')

  const out = []
  for (let i = 0; i < count; i++) out.push(formatIPv6(randomInPrefix(value, length), { compress, upper }))
  return { addresses: out, prefix: `${formatIPv6(value, { upper })}/${length}` }
}

/** Clasificación rápida de una IPv4 (para avisos de cliente). */
export function isPrivateOrReservedIPv4(s) {
  const n = ipv4ToInt(s)
  if (n === null) return false
  const inRange = (base, bits) => (n >>> (32 - bits)) === (ipv4ToInt(base) >>> (32 - bits))
  return (
    inRange('0.0.0.0', 8) || inRange('10.0.0.0', 8) || inRange('127.0.0.0', 8) ||
    inRange('169.254.0.0', 16) || inRange('172.16.0.0', 12) || inRange('192.168.0.0', 16) ||
    inRange('100.64.0.0', 10) || inRange('224.0.0.0', 4) || inRange('240.0.0.0', 4)
  )
}

const HOST_RE = /^(?=.{1,253}$)(?!-)([a-zA-Z0-9-]{1,63}(?<!-)\.)+[a-zA-Z]{2,63}$/

/** Valida un nombre de dominio (FQDN con TLD alfabético). */
export function isHostname(s) {
  return typeof s === 'string' && HOST_RE.test(s.trim().replace(/\.$/, ''))
}

/** Limpia una entrada tipo URL ("https://www.x.com/ruta") → "www.x.com". */
export function cleanHostInput(s) {
  let v = (s || '').trim()
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  v = v.replace(/^[^@/]*@/, '')
  v = v.split(/[/?#]/)[0]
  if (v.startsWith('[')) {
    const end = v.indexOf(']')
    if (end > 0) return v.slice(1, end)
  }
  // quita puerto de host:puerto (solo si no es IPv6)
  if ((v.match(/:/g) || []).length === 1) v = v.split(':')[0]
  return v.replace(/\.$/, '').toLowerCase()
}
