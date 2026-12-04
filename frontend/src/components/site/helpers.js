import { useEffect } from 'react'
import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'

export const SITE_NAME = 'MAAT-TOOLS'
export const DEFAULT_TITLE = 'MAAT-TOOLS · Herramientas de redes y desarrollo'
export const DEFAULT_DESCRIPTION = 'MAAT-TOOLS: herramientas online gratuitas de redes, seguridad y desarrollo. Sin instalar nada.'
export const BRAND_COLOR = '#ff7a00'

// Normaliza respuestas de listado (array directo o { items | data }).
export function asList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.data)) return data.data
  return []
}

// Objeto de detalle válido (descarta respuestas no-JSON, p. ej. index.html servido por error)
export const asObject = (data) => (data && typeof data === 'object' && !Array.isArray(data) ? data : null)

// Color hex seguro de la API (cae al naranja de marca si no es válido).
export function safeColor(c) {
  return typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c.trim()) ? c.trim() : BRAND_COLOR
}

// Mezcla un color con transparente: tint('#f00', 12) -> color-mix(...)
export const tint = (c, pct) => `color-mix(in oklab, ${safeColor(c)} ${pct}%, transparent)`

const nf = new Intl.NumberFormat('es-ES')
export const formatNumber = (n) => nf.format(Number(n) || 0)

export function compactNumber(n) {
  const v = Number(n) || 0
  if (v < 1000) return String(v)
  return new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '')
export const modKey = isMac ? '⌘' : 'Ctrl'

export function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url || ''
  }
}

// Título del documento: "X · MAAT-TOOLS"
export function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', description || DEFAULT_DESCRIPTION)
  }, [title, description])
}

// Categorías compartidas por navbar, footer, home… (caché en memoria 60 s).
let categoriesCache = null
export function fetchCategories() {
  const now = Date.now()
  if (!categoriesCache || now - categoriesCache.at > 60_000) {
    const promise = api.get('/categories').then(asList)
    promise.catch(() => {
      if (categoriesCache?.promise === promise) categoriesCache = null
    })
    categoriesCache = { at: now, promise }
  }
  return categoriesCache.promise
}

export function useCategories() {
  return useFetch(fetchCategories, [])
}
