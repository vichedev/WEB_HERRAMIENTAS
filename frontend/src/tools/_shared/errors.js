// Convierte errores de red/API en mensajes claros en español.

export function apiErrorMessage(err, fallback = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.') {
  if (!err) return fallback
  if (err.name === 'AbortError') return null
  // fetch lanza TypeError cuando no hay conexión o el servidor no responde
  if (err instanceof TypeError) return 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.'
  const status = err.status
  const hasJson = err.data && typeof err.data === 'object'
  if (status === 429) return 'Has hecho demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.'
  if (status === 404 && !hasJson) return 'El servicio no está disponible en este momento.'
  if (status >= 500) {
    if (hasJson && err.message && status !== 500) return err.message
    return status === 502 || status === 504
      ? 'El proveedor externo no ha respondido. Inténtalo de nuevo en unos segundos.'
      : 'El servicio no está disponible en este momento. Inténtalo de nuevo más tarde.'
  }
  return err.message || fallback
}

/** Descarga un texto como archivo. */
export function downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
