import { BlockList, isIP } from 'node:net';

/** Quita el prefijo IPv4-mapped ("::ffff:1.2.3.4" -> "1.2.3.4"). */
export function normalizeIp(ip: string | undefined | null): string {
  if (!ip) return '';
  const trimmed = ip.trim();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(trimmed);
  return mapped ? mapped[1] : trimmed;
}

/** Rangos IPv4 no públicos (privados, loopback, link-local, CGNAT, multicast, reservados...). */
const IPV4_BLOCKED: Array<[string, number]> = [
  ['0.0.0.0', 8], // "esta red" / no especificada
  ['10.0.0.0', 8], // privada
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local
  ['172.16.0.0', 12], // privada
  ['192.0.0.0', 24], // asignaciones IETF
  ['192.0.2.0', 24], // TEST-NET-1
  ['192.168.0.0', 16], // privada
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // TEST-NET-2
  ['203.0.113.0', 24], // TEST-NET-3
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reservada + broadcast
];

/** Rangos IPv6 no públicos. */
const IPV6_BLOCKED: Array<[string, number]> = [
  ['::', 96], // no especificada (::), loopback (::1) e IPv4-compatible obsoletas
  ['64:ff9b:1::', 48], // NAT64 de uso local
  ['100::', 64], // discard
  ['2001:db8::', 32], // documentación
  ['fc00::', 7], // ULA (privadas)
  ['fe80::', 10], // link-local
  ['fec0::', 10], // site-local (obsoleta)
  ['ff00::', 8], // multicast
];

const blockList = new BlockList();
for (const [net, prefix] of IPV4_BLOCKED) {
  blockList.addSubnet(net, prefix, 'ipv4');
  // Versiones IPv4-mapped (::ffff:a.b.c.d) y NAT64 (64:ff9b::a.b.c.d)
  blockList.addSubnet(`::ffff:${net}`, 96 + prefix, 'ipv6');
  blockList.addSubnet(`64:ff9b::${net}`, 96 + prefix, 'ipv6');
}
for (const [net, prefix] of IPV6_BLOCKED) {
  blockList.addSubnet(net, prefix, 'ipv6');
}

/** true si la IP NO es una dirección pública enrutable en Internet. */
export function isNonPublicIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return blockList.check(ip, 'ipv4');
  if (version === 6) return blockList.check(ip, 'ipv6');
  return true; // no es una IP válida: se trata como no pública
}
