// Utilidades de aleatoriedad criptográfica (Web Crypto). Sin dependencias, importable desde Node.

const MAX_CHUNK = 65536 // límite de getRandomValues por llamada

/** Devuelve `n` bytes aleatorios criptográficamente seguros. */
export function randomBytes(n) {
  const out = new Uint8Array(n)
  for (let i = 0; i < n; i += MAX_CHUNK) {
    globalThis.crypto.getRandomValues(out.subarray(i, Math.min(n, i + MAX_CHUNK)))
  }
  return out
}

/**
 * Entero uniforme en [0, max) sin sesgo (muestreo por rechazo sobre 32 bits).
 * max debe estar en 1..2^32.
 */
export function randomInt(max) {
  if (!Number.isInteger(max) || max < 1 || max > 0x100000000) throw new RangeError('max fuera de rango')
  if (max === 1) return 0
  const range = 0x100000000
  const limit = range - (range % max) // mayor múltiplo de max <= 2^32
  const buf = new Uint32Array(1)
  for (;;) {
    globalThis.crypto.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % max
  }
}

/** Elige un elemento al azar de un array o string. */
export function randomChoice(list) {
  return list[randomInt(list.length)]
}

/** Baraja in-place (Fisher–Yates) con aleatoriedad sin sesgo. */
export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** BigInt aleatorio de `bits` bits. */
export function randomBigInt(bits) {
  const bytes = randomBytes(Math.ceil(bits / 8))
  let v = 0n
  for (const b of bytes) v = (v << 8n) | BigInt(b)
  const extra = BigInt(bytes.length * 8 - bits)
  return v >> extra
}
