// Generación de contraseñas y frases de paso. Lógica pura con aleatoriedad sin sesgo.
import { randomInt, randomChoice, shuffle } from '../_shared/random.js'
import { WORDS } from './wordlist.js'

export const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>/?~|',
}
export const AMBIGUOUS = 'Il1O0'

export function buildPools({ upper, lower, digits, symbols, excludeAmbiguous }) {
  const strip = (s) => (excludeAmbiguous ? [...s].filter((c) => !AMBIGUOUS.includes(c)).join('') : s)
  const pools = []
  if (upper) pools.push(strip(SETS.upper))
  if (lower) pools.push(strip(SETS.lower))
  if (digits) pools.push(strip(SETS.digits))
  if (symbols) pools.push(strip(SETS.symbols))
  return pools.filter(Boolean)
}

/**
 * Genera una contraseña. Si la longitud lo permite, garantiza al menos un carácter de cada conjunto
 * elegido y después baraja el resultado.
 */
export function generatePassword(length, opts) {
  const pools = buildPools(opts)
  if (!pools.length) return ''
  const all = pools.join('')
  const chars = []
  if (length >= pools.length) for (const p of pools) chars.push(randomChoice(p))
  while (chars.length < length) chars.push(randomChoice(all))
  return shuffle(chars).join('')
}

export function passwordEntropy(length, opts) {
  const pool = buildPools(opts).join('').length
  return pool > 1 ? length * Math.log2(pool) : 0
}

/** Frase de paso: palabras de la lista, separador, mayúscula inicial y número opcional (0–99). */
export function generatePassphrase({ words = 5, separator = '-', capitalize = true, addNumber = true } = {}) {
  const list = []
  for (let i = 0; i < words; i++) {
    let w = randomChoice(WORDS)
    if (capitalize) w = w[0].toUpperCase() + w.slice(1)
    list.push(w)
  }
  if (addNumber && list.length) {
    const idx = randomInt(list.length)
    list[idx] = list[idx] + String(randomInt(100))
  }
  return list.join(separator)
}

export function passphraseEntropy({ words = 5, addNumber = true } = {}) {
  let bits = words * Math.log2(WORDS.length)
  if (addNumber && words > 0) bits += Math.log2(100) + Math.log2(words)
  return bits
}

export function strengthOf(bits) {
  if (bits < 28) return { level: 0, label: 'Muy débil' }
  if (bits < 36) return { level: 1, label: 'Débil' }
  if (bits < 60) return { level: 2, label: 'Aceptable' }
  if (bits < 100) return { level: 3, label: 'Fuerte' }
  return { level: 4, label: 'Muy fuerte' }
}

/** Tiempo estimado de fuerza bruta (mitad del espacio) a 1e10 intentos/s, en texto. */
export function crackTime(bits) {
  const seconds = Math.pow(2, bits - 1) / 1e10
  if (!Number.isFinite(seconds) || seconds > 1e18) return 'miles de millones de años'
  const units = [
    [31557600 * 1e9, 'mil millones de años'],
    [31557600 * 1e6, 'millones de años'],
    [31557600, 'años'],
    [86400, 'días'],
    [3600, 'horas'],
    [60, 'minutos'],
    [1, 'segundos'],
  ]
  if (seconds < 1) return 'al instante'
  for (const [s, name] of units) {
    if (seconds >= s) {
      const v = seconds / s
      return `${v >= 100 ? Math.round(v).toLocaleString('es-ES') : v.toFixed(1).replace('.', ',')} ${name}`
    }
  }
  return 'al instante'
}
