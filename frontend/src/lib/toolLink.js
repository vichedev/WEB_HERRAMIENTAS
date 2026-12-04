// Destino de una herramienta:
//  - type "external" (enlace): se abre directamente la URL configurada en el panel.
//  - type "internal": página /herramienta/:slug con el componente integrado.

/** URL externa segura (solo http/https) o null. */
export function externalUrl(tool) {
  if (tool?.type !== 'external' || !tool.externalUrl) return null
  try {
    const u = new URL(tool.externalUrl)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

export const toolPath = (tool) => `/herramienta/${tool.slug}`

/** Cuenta la visita sin bloquear la navegación (sobrevive al cambio de página). */
export function trackToolView(slug) {
  if (!slug) return
  try {
    fetch(`/api/tools/${encodeURIComponent(slug)}/view`, { method: 'POST', keepalive: true }).catch(() => {})
  } catch { /* ignorar */ }
}

/** Abre una herramienta externa en una pestaña nueva y cuenta la visita. */
export function openExternalTool(tool) {
  const url = externalUrl(tool)
  if (!url) return false
  trackToolView(tool.slug)
  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}
