// Base64 con soporte UTF-8 y variante URL-safe (RFC 4648 §5). Lógica pura.

export function bytesToBase64(bytes) {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin)
}

export function toUrlSafe(b64) {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function encodeText(text, { urlSafe = false } = {}) {
  const b64 = bytesToBase64(new TextEncoder().encode(text))
  return urlSafe ? toUrlSafe(b64) : b64
}

/** Base64 (estándar o URL-safe, con o sin relleno, con saltos de línea) → bytes. Lanza Error en español. */
export function base64ToBytes(input) {
  let s = String(input ?? '').replace(/\s+/g, '')
  if (s.startsWith('data:')) {
    const comma = s.indexOf(',')
    if (comma < 0 || !/;base64$/i.test(s.slice(0, comma))) throw new Error('La URL de datos no está codificada en Base64.')
    s = s.slice(comma + 1)
  }
  s = s.replace(/-/g, '+').replace(/_/g, '/')
  const bad = s.replace(/=+$/, '').search(/[^A-Za-z0-9+/]/)
  if (bad >= 0) throw new Error(`Carácter no válido en Base64: "${s.replace(/=+$/, '')[bad]}" (posición ${bad + 1}).`)
  const body = s.replace(/=+$/, '')
  if (body.length % 4 === 1) throw new Error('Longitud no válida: a la entrada Base64 le sobra o le falta algún carácter.')
  const padded = body + '='.repeat((4 - (body.length % 4)) % 4)
  const bin = atob(padded)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function decodeText(input) {
  const bytes = base64ToBytes(input)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Se ha decodificado, pero el resultado no es texto UTF-8 válido (probablemente sean datos binarios).')
  }
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`
  return `${(n / 1024 / 1024).toFixed(2).replace('.', ',')} MB`
}
