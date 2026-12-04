// Análisis sencillo del User-Agent (navegador, sistema y tipo de dispositivo). Lógica pura.

export function parseUserAgent(ua = '') {
  const s = String(ua)
  const find = (re) => { const m = s.match(re); return m ? m[1] : null }

  let browser = 'Desconocido', browserVersion = null
  const browsers = [
    ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ['Opera', /(?:OPR|Opera)\/([\d.]+)/],
    ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
    ['Vivaldi', /Vivaldi\/([\d.]+)/],
    ['Brave', /Brave\/([\d.]+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
    ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
    ['Safari', /Version\/([\d.]+).*Safari/],
  ]
  for (const [name, re] of browsers) {
    const v = find(re)
    if (v) { browser = name; browserVersion = v.split('.').slice(0, 2).join('.'); break }
  }
  if (browser === 'Desconocido' && /curl\//i.test(s)) { browser = 'curl'; browserVersion = find(/curl\/([\d.]+)/i) }

  let os = 'Desconocido', osVersion = null
  if (/Windows NT/.test(s)) {
    os = 'Windows'
    const nt = find(/Windows NT ([\d.]+)/)
    osVersion = { '10.0': '10 / 11', '6.3': '8.1', '6.2': '8', '6.1': '7', '6.0': 'Vista', '5.1': 'XP' }[nt] || nt
  } else if (/iPhone|iPad|iPod/.test(s)) {
    os = /iPad/.test(s) ? 'iPadOS' : 'iOS'
    osVersion = find(/OS ([\d_]+) like Mac OS X/)?.replace(/_/g, '.') ?? null
  } else if (/Android/.test(s)) {
    os = 'Android'
    osVersion = find(/Android ([\d.]+)/)
  } else if (/CrOS/.test(s)) {
    os = 'ChromeOS'
  } else if (/Mac OS X|Macintosh/.test(s)) {
    os = 'macOS'
    osVersion = find(/Mac OS X ([\d_.]+)/)?.replace(/_/g, '.') ?? null
  } else if (/Linux/.test(s)) {
    os = /Ubuntu/.test(s) ? 'Ubuntu' : 'Linux'
  }

  let device = 'Escritorio'
  if (/iPad|Tablet|(Android(?!.*Mobile))/.test(s)) device = 'Tableta'
  else if (/Mobi|iPhone|iPod|Android.*Mobile/.test(s)) device = 'Móvil'
  if (/bot|crawler|spider|curl\//i.test(s)) device = 'Bot / cliente automatizado'

  return { browser, browserVersion, os, osVersion, device }
}
