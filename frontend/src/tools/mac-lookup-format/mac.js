// Parseo y formato de direcciones MAC (EUI-48). Lógica pura.
import { randomBytes } from '../_shared/random.js'

/**
 * Acepta AA:BB:CC:DD:EE:FF, aa-bb-cc-dd-ee-ff, aabb.ccdd.eeff, AABBCCDDEEFF, "aa bb cc ..."
 * Devuelve { bytes: number[6], hex: 'aabbccddeeff' } o { error }.
 */
export function parseMac(input) {
  const s = String(input ?? '').trim()
  if (!s) return { error: 'Introduce una dirección MAC.' }
  if (/[^0-9a-fA-F:.\-\s]/.test(s)) return { error: 'La MAC solo puede contener dígitos hexadecimales y separadores (: - . espacio).' }

  let hex
  if (/^[0-9a-fA-F]{12}$/.test(s)) hex = s
  else if (/^[0-9a-fA-F]{4}(\.[0-9a-fA-F]{4}){2}$/.test(s)) hex = s.replace(/\./g, '')
  else if (/^[0-9a-fA-F]{1,2}([:\-\s])[0-9a-fA-F]{1,2}(\1[0-9a-fA-F]{1,2}){4}$/.test(s)) {
    hex = s.split(/[:\-\s]/).map((p) => p.padStart(2, '0')).join('')
  } else {
    const compact = s.replace(/[:.\-\s]/g, '')
    if (compact.length !== 12) return { error: `Una MAC tiene 12 dígitos hexadecimales (48 bits); se han encontrado ${compact.length}.` }
    return { error: 'Separadores inconsistentes. Usa un formato como AA:BB:CC:DD:EE:FF, AA-BB-CC-DD-EE-FF o AABB.CCDD.EEFF.' }
  }
  hex = hex.toLowerCase()
  const bytes = hex.match(/../g).map((h) => parseInt(h, 16))
  return { bytes, hex }
}

export function formatMac(hex) {
  const h = hex.toLowerCase()
  const pairs = h.match(/../g)
  return {
    colonUpper: pairs.join(':').toUpperCase(),
    colonLower: pairs.join(':'),
    hyphenLower: pairs.join('-'),
    hyphenUpper: pairs.join('-').toUpperCase(),
    cisco: h.match(/.{4}/g).join('.'),
    bare: h.toUpperCase(),
  }
}

/** Banderas del primer octeto y partes de la dirección. */
export function macInfo(bytes) {
  const first = bytes[0]
  const multicast = (first & 0x01) === 1 // bit I/G
  const local = (first & 0x02) === 2 // bit U/L
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  const broadcast = hex === 'ffffffffffff'
  const zero = hex === '000000000000'
  return {
    multicast,
    local,
    broadcast,
    zero,
    oui: hex.slice(0, 6).toUpperCase().match(/../g).join(':'),
    nic: hex.slice(6).toUpperCase().match(/../g).join(':'),
    firstOctetBinary: first.toString(2).padStart(8, '0'),
    // EUI-64 modificado (para SLAAC): inserta FFFE e invierte el bit U/L
    eui64: (() => {
      const b = [first ^ 0x02, bytes[1], bytes[2], 0xff, 0xfe, bytes[3], bytes[4], bytes[5]]
      const h = b.map((x) => x.toString(16).padStart(2, '0')).join('')
      return h.match(/.{4}/g).join(':')
    })(),
  }
}

/** MAC aleatoria. local=true → bit U/L a 1 (administrada localmente). Siempre unicast salvo multicast=true. */
export function randomMac({ local = true, multicast = false } = {}) {
  const b = Array.from(randomBytes(6))
  b[0] = (b[0] & 0xfc) | (local ? 0x02 : 0) | (multicast ? 0x01 : 0)
  return b.map((x) => x.toString(16).padStart(2, '0')).join('')
}
