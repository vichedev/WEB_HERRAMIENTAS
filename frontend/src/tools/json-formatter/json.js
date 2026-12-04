// Utilidades JSON: tokenizado para resaltado, ordenación de claves, estadísticas y errores. Lógica pura.

/** Ordena claves de objetos recursivamente (orden alfabético estable, sensible a mayúsculas como localeCompare). */
export function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep)
  if (value && typeof value === 'object') {
    const out = {}
    for (const k of Object.keys(value).sort((a, b) => a.localeCompare(b))) out[k] = sortKeysDeep(value[k])
    return out
  }
  return value
}

/** { keys, depth, objects, arrays } — keys cuenta todas las claves de todos los objetos. */
export function jsonStats(value) {
  let keys = 0, objects = 0, arrays = 0
  const walk = (v, d) => {
    if (Array.isArray(v)) {
      arrays++
      let max = d
      for (const x of v) max = Math.max(max, walk(x, d + 1))
      return max
    }
    if (v && typeof v === 'object') {
      objects++
      const ks = Object.keys(v)
      keys += ks.length
      let max = d
      for (const k of ks) max = Math.max(max, walk(v[k], d + 1))
      return max
    }
    return d - 1
  }
  const depth = walk(value, 1)
  return { keys, depth: Math.max(depth, 0), objects, arrays }
}

export function byteLength(str) {
  return new TextEncoder().encode(str).length
}

/** Línea y columna (1-based) de un índice dentro del texto. */
export function lineColFromIndex(text, index) {
  const before = text.slice(0, index)
  const lines = before.split('\n')
  return { line: lines.length, column: lines[lines.length - 1].length + 1 }
}

/** Intenta extraer línea/columna del mensaje de error de JSON.parse (V8, SpiderMonkey, JSC). */
export function parseErrorLocation(message, text) {
  const lc = message.match(/line (\d+) column (\d+)/i)
  if (lc) return { line: Number(lc[1]), column: Number(lc[2]) }
  const pos = message.match(/position (\d+)/i)
  if (pos) return lineColFromIndex(text, Number(pos[1]))
  if (/unexpected end/i.test(message)) return lineColFromIndex(text, text.length)
  return null
}

/**
 * Analizador JSON estricto mínimo que solo localiza el primer error.
 * Devuelve null si el texto es válido, o { index, message } con un mensaje en español.
 * No depende del formato de los mensajes de error del navegador.
 */
export function findJsonError(text) {
  let i = 0
  const n = text.length
  class E { constructor(index, message) { this.index = index; this.message = message } }
  const END = 'El JSON termina de forma inesperada (¿falta cerrar una llave, corchete o comilla?).'
  const fail = (msg, at = i, keep = false) => { throw new E(at, at >= n && !keep ? END : msg) }
  const ws = () => { while (i < n && (text[i] === ' ' || text[i] === '\t' || text[i] === '\n' || text[i] === '\r')) i++ }
  const show = (c) => (c === undefined ? 'fin del texto' : `"${c}"`)

  const string = () => {
    i++ // comilla inicial
    while (i < n) {
      const c = text[i]
      if (c === '"') { i++; return }
      if (c === '\\') {
        const e = text[i + 1]
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('Secuencia \\u no válida: se esperaban 4 dígitos hexadecimales.')
          i += 6
        } else if ('"\\/bfnrt'.includes(e) && e !== undefined) i += 2
        else fail(`Secuencia de escape no válida: \\${e ?? ''}`)
        continue
      }
      if (c.charCodeAt(0) < 0x20) fail('Carácter de control (p. ej. salto de línea) sin escapar dentro de una cadena.')
      i++
    }
    fail('Cadena sin cerrar: falta la comilla doble final.', i, true)
  }
  const number = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i, i + 400))
    if (!m || !m[0] || m[0] === '-') fail('Número no válido.')
    i += m[0].length
  }
  const value = (depth) => {
    ws()
    if (depth > 5000) fail('Anidamiento demasiado profundo.')
    const c = text[i]
    if (c === '{') {
      i++; ws()
      if (text[i] === '}') { i++; return }
      for (;;) {
        ws()
        if (text[i] !== '"') fail(text[i] === "'" ? 'Las claves deben ir entre comillas dobles, no simples.' : text[i] === '}' ? 'Coma sobrante antes de "}".' : `Se esperaba un nombre de propiedad entre comillas dobles y se encontró ${show(text[i])}.`)
        string(); ws()
        if (text[i] !== ':') fail(`Se esperaba ":" después del nombre de la propiedad y se encontró ${show(text[i])}.`)
        i++
        value(depth + 1); ws()
        if (text[i] === ',') { i++; continue }
        if (text[i] === '}') { i++; return }
        fail(`Se esperaba "," o "}" y se encontró ${show(text[i])}.`)
      }
    }
    if (c === '[') {
      i++; ws()
      if (text[i] === ']') { i++; return }
      for (;;) {
        ws()
        if (text[i] === ']') fail('Coma sobrante antes de "]".')
        value(depth + 1); ws()
        if (text[i] === ',') { i++; continue }
        if (text[i] === ']') { i++; return }
        fail(`Se esperaba "," o "]" y se encontró ${show(text[i])}.`)
      }
    }
    if (c === '"') return string()
    if (c === "'") fail('Las cadenas deben ir entre comillas dobles, no simples.')
    if (c === '-' || (c >= '0' && c <= '9')) return number()
    for (const lit of ['true', 'false', 'null']) if (text.startsWith(lit, i)) { i += lit.length; return }
        fail(`Valor no válido: carácter inesperado ${show(c)}.`)
  }

  try {
    ws()
    if (i >= n) return { index: 0, message: 'El texto está vacío.' }
    value(0); ws()
    if (i < n) fail('Hay contenido adicional después del final del JSON.')
    return null
  } catch (e) {
    if (e instanceof E) return { index: e.index, message: e.message }
    throw e
  }
}

/**
 * Tokeniza un texto JSON (ya formateado o no) para resaltado.
 * Tipos: key, string, number, boolean, null, punct, ws, other.
 */
export function tokenizeJson(text) {
  const tokens = []
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b|([{}[\],:])|(\s+)|(.)/gsy
  let m
  re.lastIndex = 0
  while (re.lastIndex < text.length && (m = re.exec(text))) {
    if (m[1] !== undefined) {
      if (m[2] !== undefined) {
        tokens.push({ type: 'key', value: m[1] })
        tokens.push({ type: 'punct', value: m[2] })
      } else tokens.push({ type: 'string', value: m[1] })
    } else if (m[3] !== undefined) tokens.push({ type: 'number', value: m[3] })
    else if (m[4] !== undefined) tokens.push({ type: 'boolean', value: m[4] })
    else if (m[5] !== undefined) tokens.push({ type: 'null', value: m[5] })
    else if (m[6] !== undefined) tokens.push({ type: 'punct', value: m[6] })
    else if (m[7] !== undefined) tokens.push({ type: 'ws', value: m[7] })
    else tokens.push({ type: 'other', value: m[8] })
  }
  return tokens
}
