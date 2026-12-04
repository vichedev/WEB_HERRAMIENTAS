// MD5 (RFC 1321) sobre Uint8Array. Web Crypto no ofrece MD5, así que se implementa aquí.
// Solo para sumas de verificación: MD5 NO es seguro para usos criptográficos.

const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]
const K = new Int32Array(64)
for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) | 0

/** Devuelve el MD5 (16 bytes) de los datos. */
export function md5Bytes(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  const len = bytes.length
  const padded = new Uint8Array((((len + 8) >>> 6) + 1) << 6)
  padded.set(bytes)
  padded[len] = 0x80
  const bitLenLo = (len << 3) >>> 0
  const bitLenHi = Math.floor(len / 0x20000000) >>> 0
  const dv = new DataView(padded.buffer)
  dv.setUint32(padded.length - 8, bitLenLo, true)
  dv.setUint32(padded.length - 4, bitLenHi, true)

  let a0 = 0x67452301 | 0, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476 | 0
  const M = new Int32Array(16)
  for (let off = 0; off < padded.length; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getInt32(off + j * 4, true)
    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let F, g
      if (i < 16) { F = (B & C) | (~B & D); g = i }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15 }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15 }
      else { F = C ^ (B | ~D); g = (7 * i) & 15 }
      F = (F + A + K[i] + M[g]) | 0
      A = D; D = C; C = B
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) | 0
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0
  }
  const out = new Uint8Array(16)
  const odv = new DataView(out.buffer)
  odv.setInt32(0, a0, true); odv.setInt32(4, b0, true); odv.setInt32(8, c0, true); odv.setInt32(12, d0, true)
  return out
}

export function toHex(bytes) {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += b.toString(16).padStart(2, '0')
  return s
}

/** MD5 en hexadecimal (minúsculas). Acepta string (UTF-8), Uint8Array o ArrayBuffer. */
export function md5Hex(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  return toHex(md5Bytes(bytes))
}
