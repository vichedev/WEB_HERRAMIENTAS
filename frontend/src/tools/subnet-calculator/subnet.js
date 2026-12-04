// Cálculo de subredes IPv4. Lógica pura (enteros sin signo de 32 bits).
import { ipv4ToInt, intToIpv4 } from '../_shared/net.js'

export const maskFromPrefix = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0)

/** Prefijo a partir de una máscara en entero; null si no es contigua. */
export function prefixFromMask(mask) {
  mask >>>= 0
  const inv = ~mask >>> 0
  if (((inv + 1) & inv) !== 0) return null // los bits de host deben ser 0...01...1
  let p = 0
  for (let i = 31; i >= 0; i--) if ((mask >>> i) & 1) p++
  return p
}

/** Acepta "/24", "24" o "255.255.255.0". Devuelve el prefijo o null. */
export function parseMaskOrPrefix(s) {
  const v = String(s ?? '').trim().replace(/^\//, '')
  if (/^\d{1,2}$/.test(v)) {
    const p = Number(v)
    return p >= 0 && p <= 32 ? p : null
  }
  const m = ipv4ToInt(v)
  if (m === null) return null
  return prefixFromMask(m)
}

/**
 * Interpreta "192.168.1.10/24", "192.168.1.10 255.255.255.0" o solo la IP (usa fallbackPrefix).
 * Devuelve { ip, prefix } o { error }.
 */
export function parseSubnetInput(text, fallbackPrefix) {
  const s = String(text ?? '').trim()
  if (!s) return { error: 'Introduce una dirección IPv4.' }
  const m = s.match(/^([^\s/]+)\s*(?:\/\s*|\s+)?(\S+)?$/)
  if (!m) return { error: 'Formato no reconocido. Ejemplo: 192.168.1.10/24' }
  const ip = ipv4ToInt(m[1])
  if (ip === null) return { error: `"${m[1]}" no es una dirección IPv4 válida.` }
  let prefix = fallbackPrefix
  if (m[2] !== undefined) {
    prefix = parseMaskOrPrefix(m[2])
    if (prefix === null) return { error: `"${m[2]}" no es un prefijo (/0–/32) ni una máscara válida.` }
  }
  return { ip, prefix }
}

export function ipClass(ip) {
  const o = ip >>> 24
  if (o < 128) return 'A'
  if (o < 192) return 'B'
  if (o < 224) return 'C'
  if (o < 240) return 'D (multicast)'
  return 'E (reservada)'
}

const inNet = (ip, base, bits) => bits === 0 || (ip >>> (32 - bits)) === (ipv4ToInt(base) >>> (32 - bits))

/** Tipo de dirección: { scope: 'private'|'public'|'special', label } */
export function ipScope(ip) {
  const special = [
    ['0.0.0.0', 8, 'special', 'Red "esta red" (0.0.0.0/8)'],
    ['127.0.0.0', 8, 'special', 'Loopback (127.0.0.0/8)'],
    ['169.254.0.0', 16, 'special', 'Enlace local (169.254.0.0/16)'],
    ['100.64.0.0', 10, 'special', 'CGNAT compartida (100.64.0.0/10)'],
    ['10.0.0.0', 8, 'private', 'Privada (10.0.0.0/8)'],
    ['172.16.0.0', 12, 'private', 'Privada (172.16.0.0/12)'],
    ['192.168.0.0', 16, 'private', 'Privada (192.168.0.0/16)'],
    ['192.0.2.0', 24, 'special', 'Documentación (TEST-NET-1)'],
    ['198.51.100.0', 24, 'special', 'Documentación (TEST-NET-2)'],
    ['203.0.113.0', 24, 'special', 'Documentación (TEST-NET-3)'],
    ['198.18.0.0', 15, 'special', 'Pruebas de rendimiento (198.18.0.0/15)'],
    ['224.0.0.0', 4, 'special', 'Multicast (224.0.0.0/4)'],
    ['255.255.255.255', 32, 'special', 'Difusión limitada'],
    ['240.0.0.0', 4, 'special', 'Reservada (240.0.0.0/4)'],
  ]
  for (const [base, bits, scope, label] of special) if (inNet(ip, base, bits)) return { scope, label }
  return { scope: 'public', label: 'Pública' }
}

export const toBinary = (n) => (n >>> 0).toString(2).padStart(32, '0')
export const toDottedBinary = (n) => toBinary(n).match(/.{8}/g).join('.')

/** Calcula todos los datos de la subred. */
export function calcSubnet(ip, prefix) {
  ip >>>= 0
  const mask = maskFromPrefix(prefix)
  const wildcard = ~mask >>> 0
  const network = (ip & mask) >>> 0
  const broadcast = (network | wildcard) >>> 0
  const total = 2 ** (32 - prefix)
  let usable, first, last
  if (prefix === 32) { usable = 1; first = last = network }
  else if (prefix === 31) { usable = 2; first = network; last = broadcast } // RFC 3021
  else { usable = total - 2; first = network + 1; last = broadcast - 1 }
  return {
    ip: intToIpv4(ip),
    prefix,
    cidr: `${intToIpv4(network)}/${prefix}`,
    network: intToIpv4(network),
    broadcast: intToIpv4(broadcast),
    firstHost: intToIpv4(first),
    lastHost: intToIpv4(last),
    netmask: intToIpv4(mask),
    wildcard: intToIpv4(wildcard),
    total,
    usable,
    ipClass: ipClass(ip),
    scope: ipScope(ip),
    hexIp: '0x' + ip.toString(16).padStart(8, '0').toUpperCase(),
    ipBinary: toDottedBinary(ip),
    maskBinary: toDottedBinary(mask),
    networkInt: network,
  }
}

/**
 * Divide network/prefix en subredes /newPrefix. Devuelve { count, rows, truncated }.
 * Limita las filas a `cap`.
 */
export function splitSubnet(network, prefix, newPrefix, cap = 256) {
  if (newPrefix < prefix || newPrefix > 32) return { count: 0, rows: [], truncated: false }
  const count = 2 ** (newPrefix - prefix)
  const size = 2 ** (32 - newPrefix)
  const base = (network & maskFromPrefix(prefix)) >>> 0
  const rows = []
  for (let i = 0; i < Math.min(count, cap); i++) {
    const net = (base + i * size) >>> 0
    const info = calcSubnet(net, newPrefix)
    rows.push({ index: i + 1, cidr: info.cidr, network: info.network, first: info.firstHost, last: info.lastHost, broadcast: info.broadcast, usable: info.usable })
  }
  return { count, rows, truncated: count > cap }
}
