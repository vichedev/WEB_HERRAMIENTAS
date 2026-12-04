// Utilidades del comprobador de puertos. Lógica pura.

export const MAX_PORTS = 20

export const PRESETS = [
  { id: 'web', label: 'Web', ports: [80, 443] },
  { id: 'mail', label: 'Correo', ports: [25, 465, 587, 993, 995] },
  { id: 'remote', label: 'Remoto', ports: [22, 3389, 5900] },
  { id: 'db', label: 'Bases de datos', ports: [3306, 5432, 6379, 27017] },
]

export const SERVICES = {
  20: 'FTP (datos)', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3',
  111: 'RPC', 123: 'NTP', 135: 'MS RPC', 139: 'NetBIOS', 143: 'IMAP', 161: 'SNMP', 389: 'LDAP', 443: 'HTTPS',
  445: 'SMB', 465: 'SMTPS', 514: 'Syslog', 587: 'SMTP (envío)', 636: 'LDAPS', 853: 'DNS sobre TLS',
  993: 'IMAPS', 995: 'POP3S', 1194: 'OpenVPN', 1433: 'SQL Server', 1521: 'Oracle', 1883: 'MQTT',
  2049: 'NFS', 2375: 'Docker', 2376: 'Docker (TLS)', 3000: 'Desarrollo web', 3306: 'MySQL',
  3389: 'RDP', 5060: 'SIP', 5432: 'PostgreSQL', 5672: 'AMQP', 5900: 'VNC', 6379: 'Redis',
  6443: 'Kubernetes API', 8000: 'HTTP alternativo', 8080: 'HTTP alternativo', 8443: 'HTTPS alternativo',
  8888: 'HTTP alternativo', 9000: 'HTTP alternativo', 9090: 'Prometheus', 9200: 'Elasticsearch',
  11211: 'Memcached', 25565: 'Minecraft', 27017: 'MongoDB', 51820: 'WireGuard',
}

/**
 * Parsea "80, 443 8000-8005" → { ports: number[], error? }. Deduplica y mantiene el orden de aparición.
 */
export function parsePortList(text) {
  const s = String(text ?? '').trim()
  if (!s) return { ports: [] }
  const ports = []
  const seen = new Set()
  for (const part of s.split(/[\s,;]+/).filter(Boolean)) {
    const range = part.match(/^(\d{1,5})\s*-\s*(\d{1,5})$/)
    if (range) {
      const a = Number(range[1]), b = Number(range[2])
      if (a < 1 || b > 65535 || a > 65535 || b < 1) return { ports, error: `Rango fuera de límites: ${part} (1–65535).` }
      if (a > b) return { ports, error: `Rango invertido: ${part}.` }
      if (b - a + 1 > MAX_PORTS) return { ports, error: `El rango ${part} tiene más de ${MAX_PORTS} puertos.` }
      for (let p = a; p <= b; p++) if (!seen.has(p)) { seen.add(p); ports.push(p) }
    } else if (/^\d{1,5}$/.test(part)) {
      const p = Number(part)
      if (p < 1 || p > 65535) return { ports, error: `Puerto fuera de rango: ${part} (1–65535).` }
      if (!seen.has(p)) { seen.add(p); ports.push(p) }
    } else {
      return { ports, error: `Entrada no válida: "${part}". Usa números separados por comas o rangos como 8000-8005.` }
    }
  }
  return { ports }
}

/** Une listas de puertos sin duplicados, manteniendo el orden. */
export function mergePorts(...lists) {
  const out = []
  const seen = new Set()
  for (const l of lists) for (const p of l) if (!seen.has(p)) { seen.add(p); out.push(p) }
  return out
}
