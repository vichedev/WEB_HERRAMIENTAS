import { lookup, Resolver } from 'node:dns/promises';
import { isIP, Socket } from 'node:net';
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { isNonPublicIp, normalizeIp } from '../common/ip.util.js';
import type { DnsType } from './utils.dto.js';

const PORT_TIMEOUT_MS = 2000;
const GEO_CACHE_TTL_MS = 10 * 60 * 1000;
const GEO_CACHE_MAX = 1000;

/** Resolutores públicos de respaldo si los del sistema no responden. */
const FALLBACK_DNS_SERVERS = ['1.1.1.1', '8.8.8.8'];
/** Errores de transporte (el servidor DNS no respondió), no respuestas DNS. */
const DNS_TRANSPORT_ERRORS = new Set([
  'ECONNREFUSED',
  'ETIMEOUT',
  'ECANCELLED',
  'EREFUSED',
]);

const WELL_KNOWN_PORTS: Record<number, string> = {
  21: 'ftp',
  22: 'ssh',
  23: 'telnet',
  25: 'smtp',
  53: 'dns',
  80: 'http',
  110: 'pop3',
  143: 'imap',
  443: 'https',
  445: 'smb',
  465: 'smtps',
  587: 'submission',
  993: 'imaps',
  995: 'pop3s',
  1433: 'mssql',
  3306: 'mysql',
  3389: 'rdp',
  5432: 'postgresql',
  5900: 'vnc',
  6379: 'redis',
  8080: 'http-alt',
  8443: 'https-alt',
  27017: 'mongodb',
};

export interface PortResult {
  port: number;
  open: boolean;
  service: string | null;
  ms: number | null;
}

export interface GeoIpResult {
  ip: string;
  type: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  isp: string | null;
  org: string | null;
  asn: number | null;
  timezone: string | null;
}

interface IpWhoIsResponse {
  success: boolean;
  message?: string;
  ip?: string;
  type?: string;
  country?: string;
  country_code?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  connection?: { asn?: number; org?: string; isp?: string };
  timezone?: { id?: string };
}

@Injectable()
export class UtilsService {
  private readonly logger = new Logger(UtilsService.name);
  private readonly geoCache = new Map<
    string,
    { expires: number; data: GeoIpResult }
  >();

  // ---------- Puertos ----------

  async checkPorts(host: string, ports: number[]) {
    const target = host.replace(/^\[(.*)\]$/, '$1'); // admite "[::1]"
    let resolvedIp: string;
    try {
      resolvedIp = normalizeIp(
        (await lookup(target, { order: 'ipv4first' })).address,
      );
    } catch {
      throw new BadRequestException(`No se pudo resolver el host "${host}"`);
    }

    if (isNonPublicIp(resolvedIp)) {
      throw new BadRequestException(
        'No se permite comprobar direcciones privadas, locales, multicast o reservadas',
      );
    }

    const unique = [...new Set(ports)];
    const results = await Promise.all(
      unique.map((port) => this.probePort(resolvedIp, port)),
    );
    return { host, resolvedIp, results };
  }

  private probePort(ip: string, port: number): Promise<PortResult> {
    const service = WELL_KNOWN_PORTS[port] ?? null;
    return new Promise((resolve) => {
      const socket = new Socket();
      const start = performance.now();
      let settled = false;
      const finish = (open: boolean) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve({
          port,
          open,
          service,
          ms: open ? Math.round(performance.now() - start) : null,
        });
      };
      socket.setTimeout(PORT_TIMEOUT_MS);
      socket.once('connect', () => finish(true));
      socket.once('timeout', () => finish(false));
      socket.once('error', () => finish(false));
      socket.connect({ host: ip, port });
    });
  }

  // ---------- DNS ----------

  /** DNS_SERVERS (coma) fuerza servidores concretos; si no, los del sistema con respaldo. */
  private readonly dnsServers = (process.env.DNS_SERVERS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  private createResolver(servers?: string[]): Resolver {
    const resolver = new Resolver({ timeout: 3000, tries: 2 });
    if (servers?.length) resolver.setServers(servers);
    return resolver;
  }

  private async queryDns(
    resolver: Resolver,
    host: string,
    type: DnsType,
  ): Promise<unknown[]> {
    switch (type) {
      case 'A':
        return resolver.resolve4(host);
      case 'AAAA':
        return resolver.resolve6(host);
      case 'MX':
        return (await resolver.resolveMx(host)).sort(
          (a, b) => a.priority - b.priority,
        );
      case 'TXT':
        return (await resolver.resolveTxt(host)).map((chunks) =>
          chunks.join(''),
        );
      case 'NS':
        return resolver.resolveNs(host);
      case 'CNAME':
        return resolver.resolveCname(host);
    }
  }

  async dnsLookup(name: string, type: DnsType) {
    const host = name.replace(/\.$/, '');
    const attempts: Array<string[] | undefined> = this.dnsServers.length
      ? [this.dnsServers]
      : [undefined, FALLBACK_DNS_SERVERS];

    let lastCode = 'error desconocido';
    for (const servers of attempts) {
      try {
        const records = await this.queryDns(
          this.createResolver(servers),
          host,
          type,
        );
        return { name: host, type, records };
      } catch (error) {
        const code =
          (error as NodeJS.ErrnoException).code ?? 'error desconocido';
        if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'NXDOMAIN') {
          return { name: host, type, records: [] };
        }
        lastCode = code;
        if (!DNS_TRANSPORT_ERRORS.has(code)) break;
      }
    }
    this.logger.warn(`DNS ${type} ${host}: ${lastCode}`);
    throw new BadGatewayException(
      `No se pudo completar la consulta DNS (${lastCode})`,
    );
  }

  // ---------- GeoIP ----------

  async geoIp(
    requestedIp: string | undefined,
    clientIp: string,
  ): Promise<GeoIpResult> {
    let target: string; // '' = IP pública del servidor
    if (requestedIp) {
      const ip = normalizeIp(requestedIp);
      if (!isIP(ip))
        throw new BadRequestException('La IP indicada no es válida');
      if (isNonPublicIp(ip)) {
        throw new BadRequestException(
          'No se puede geolocalizar una IP privada, local o reservada',
        );
      }
      target = ip;
    } else {
      const ip = normalizeIp(clientIp);
      // En local (loopback/privada) se geolocaliza la IP pública del servidor.
      target = isIP(ip) && !isNonPublicIp(ip) ? ip : '';
    }

    const cacheKey = target || '__self__';
    const cached = this.geoCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return cached.data;

    let body: IpWhoIsResponse;
    try {
      const res = await fetch(
        `https://ipwho.is/${encodeURIComponent(target)}`,
        {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      body = (await res.json()) as IpWhoIsResponse;
    } catch (error) {
      this.logger.warn(`ipwho.is falló: ${String(error)}`);
      throw new BadGatewayException(
        'El servicio de geolocalización no está disponible en este momento',
      );
    }

    if (!body.success) {
      throw new BadGatewayException(
        `El servicio de geolocalización devolvió un error${body.message ? `: ${body.message}` : ''}`,
      );
    }

    const data: GeoIpResult = {
      ip: body.ip ?? target,
      type: body.type ?? null,
      country: body.country ?? null,
      countryCode: body.country_code ?? null,
      region: body.region ?? null,
      city: body.city ?? null,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      isp: body.connection?.isp ?? null,
      org: body.connection?.org ?? null,
      asn: body.connection?.asn ?? null,
      timezone: body.timezone?.id ?? null,
    };

    if (this.geoCache.size >= GEO_CACHE_MAX) {
      const now = Date.now();
      for (const [key, value] of this.geoCache) {
        if (value.expires <= now) this.geoCache.delete(key);
      }
      if (this.geoCache.size >= GEO_CACHE_MAX) {
        this.geoCache.delete(this.geoCache.keys().next().value!);
      }
    }
    this.geoCache.set(cacheKey, {
      expires: Date.now() + GEO_CACHE_TTL_MS,
      data,
    });
    return data;
  }
}
