const nf = new Intl.NumberFormat('es-ES')
export const formatNumber = (n) => nf.format(Number(n) || 0)

export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
export function timeAgo(iso) {
  if (!iso) return ''
  const diff = (new Date(iso).getTime() - Date.now()) / 1000
  if (Number.isNaN(diff)) return ''
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit)
  }
  return 'justo ahora'
}

// Mensajes de la API: ApiError.data.message puede ser string o string[]
export function apiErrorList(err) {
  const m = err?.data?.message
  if (Array.isArray(m)) return m
  return [err?.message || 'Ha ocurrido un error inesperado']
}

export function isNetworkError(err) {
  return !err?.status || err.status >= 500
}

export const ROLE_LABELS = { admin: 'Administrador', editor: 'Editor' }

// Paleta del logo para colores de categoría
export const COLOR_PRESETS = ['#ff7a00', '#f0393f', '#0ea5e9', '#14d3d3', '#fbb614', '#8b5cf6', '#22c55e']

export function initials(name = '') {
  return (
    String(name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?'
  )
}
