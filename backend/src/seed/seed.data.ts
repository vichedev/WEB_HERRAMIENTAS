import type { ToolType } from '../tools/tool.entity.js';

export interface SeedCategory {
  name: string;
  slug: string;
  icon: string;
  color: string;
  order: number;
  description: string;
}

export interface SeedTool {
  category: string; // slug de la categoría
  name: string;
  slug: string;
  type: ToolType;
  componentKey?: string;
  externalUrl?: string;
  icon: string;
  imageUrl?: string;
  isFeatured?: boolean;
  badge?: string;
  shortDescription: string;
  description: string;
  tags: string[];
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: 'Redes',
    slug: 'redes',
    icon: 'network',
    color: '#0ea5e9',
    order: 0,
    description: 'Diagnóstico, direccionamiento y análisis de redes',
  },
  {
    name: 'Seguridad',
    slug: 'seguridad',
    icon: 'shield-check',
    color: '#f0393f',
    order: 1,
    description: 'Contraseñas, hashes y utilidades de seguridad',
  },
  {
    name: 'Desarrollo',
    slug: 'desarrollo',
    icon: 'code-xml',
    color: '#14d3d3',
    order: 2,
    description: 'Codificadores, formateadores y generadores para developers',
  },
  {
    name: 'Recursos externos',
    slug: 'recursos-externos',
    icon: 'external-link',
    color: '#fbb614',
    order: 3,
    description: 'Herramientas de terceros que recomendamos',
  },
];

export const SEED_TOOLS: SeedTool[] = [
  // ---------- Redes ----------
  {
    category: 'redes',
    name: 'Generador IPv6',
    slug: 'generador-ipv6',
    type: 'internal',
    componentKey: 'ipv6-generator',
    icon: 'globe',
    imageUrl: '/img/herramientas/ipv6.png',
    isFeatured: true,
    badge: 'Nuevo',
    shortDescription:
      'Genera direcciones IPv6 aleatorias, unique local (ULA) o de documentación en un clic.',
    description:
      'Crea direcciones IPv6 válidas al instante para laboratorios, pruebas o documentación. ' +
      'Elige el tipo de dirección y el prefijo, y obtén el resultado en formato completo y comprimido. ' +
      'Ideal para practicar subnetting IPv6 o preparar configuraciones sin riesgo de colisiones.',
    tags: ['ipv6', 'ip', 'red', 'generador', 'direcciones'],
  },
  {
    category: 'redes',
    name: 'Geolocalización de IP',
    slug: 'geolocalizacion-ip',
    type: 'internal',
    componentKey: 'ip-geolocation',
    icon: 'map-pin',
    imageUrl: '/img/herramientas/ipgeo.png',
    isFeatured: true,
    shortDescription:
      'Descubre el país, la ciudad, el proveedor y el ASN asociados a cualquier dirección IP pública.',
    description:
      'Introduce una dirección IPv4 o IPv6 pública y obtén su ubicación aproximada, proveedor de Internet, ' +
      'organización, ASN y zona horaria. Si no indicas ninguna IP, se usa la tuya. ' +
      'Útil para investigar accesos sospechosos o verificar el origen de una conexión.',
    tags: ['ip', 'geolocalizacion', 'geoip', 'isp', 'asn', 'red'],
  },
  {
    category: 'redes',
    name: 'Comprobador de puertos',
    slug: 'comprobador-puertos',
    type: 'internal',
    componentKey: 'port-checker',
    icon: 'radar',
    imageUrl: '/img/herramientas/scanip.png',
    isFeatured: true,
    shortDescription:
      'Comprueba si los puertos TCP de un host o IP pública están abiertos y accesibles desde Internet.',
    description:
      'Verifica desde nuestro servidor si un equipo expone servicios en los puertos que indiques (hasta 20 a la vez). ' +
      'Te muestra qué puertos responden, el servicio habitual asociado y el tiempo de conexión. ' +
      'Perfecto para comprobar redirecciones de puertos (NAT) o reglas de firewall.',
    tags: ['puertos', 'tcp', 'escaner', 'firewall', 'nat', 'red'],
  },
  {
    category: 'redes',
    name: '¿Cuál es mi IP?',
    slug: 'mi-ip',
    type: 'internal',
    componentKey: 'my-ip',
    icon: 'wifi',
    shortDescription:
      'Muestra al instante tu dirección IP pública y el agente de usuario de tu navegador.',
    description:
      'Consulta la dirección IP pública con la que sales a Internet y la información básica de tu navegador. ' +
      'Es el primer paso para configurar accesos remotos, listas blancas o diagnosticar problemas de conexión.',
    tags: ['ip', 'ip publica', 'mi ip', 'red', 'user-agent'],
  },
  {
    category: 'redes',
    name: 'Calculadora de subredes',
    slug: 'calculadora-subredes',
    type: 'internal',
    componentKey: 'subnet-calculator',
    icon: 'calculator',
    isFeatured: true,
    shortDescription:
      'Calcula máscara, red, broadcast, rango de hosts y número de equipos de cualquier subred IPv4.',
    description:
      'Introduce una dirección IPv4 con su prefijo CIDR o máscara y obtén todos los datos de la subred: ' +
      'dirección de red, broadcast, primer y último host utilizable, wildcard y total de hosts. ' +
      'Una ayuda imprescindible para diseñar redes y preparar exámenes de redes.',
    tags: ['subred', 'subnetting', 'cidr', 'mascara', 'ipv4', 'red'],
  },
  {
    category: 'redes',
    name: 'Consulta DNS',
    slug: 'consulta-dns',
    type: 'internal',
    componentKey: 'dns-lookup',
    icon: 'server',
    shortDescription:
      'Consulta los registros DNS (A, AAAA, MX, TXT, NS y CNAME) de cualquier dominio.',
    description:
      'Resuelve los registros DNS de un dominio y comprueba hacia dónde apunta realmente. ' +
      'Revisa servidores de correo (MX), registros SPF/DKIM (TXT), servidores de nombres y alias. ' +
      'Muy útil tras migrar un dominio o configurar el correo.',
    tags: ['dns', 'dominio', 'mx', 'txt', 'ns', 'cname', 'red'],
  },
  {
    category: 'redes',
    name: 'Formateador de MAC',
    slug: 'formateador-mac',
    type: 'internal',
    componentKey: 'mac-lookup-format',
    icon: 'cpu',
    shortDescription:
      'Valida y convierte direcciones MAC entre formatos: dos puntos, guiones, Cisco y sin separadores.',
    description:
      'Pega una dirección MAC en cualquier formato y conviértela al que necesites (AA:BB:CC:DD:EE:FF, ' +
      'AA-BB-CC-DD-EE-FF, aabb.ccdd.eeff...). Además identifica si es unicast/multicast y ' +
      'administrada global o localmente.',
    tags: ['mac', 'direccion mac', 'formato', 'cisco', 'red'],
  },

  // ---------- Seguridad ----------
  {
    category: 'seguridad',
    name: 'Generador de contraseñas',
    slug: 'generador-contrasenas',
    type: 'internal',
    componentKey: 'password-generator',
    icon: 'key-round',
    isFeatured: true,
    badge: 'Popular',
    shortDescription:
      'Crea contraseñas seguras y aleatorias con la longitud y los tipos de caracteres que elijas.',
    description:
      'Genera contraseñas robustas directamente en tu navegador, sin que salgan de tu equipo. ' +
      'Ajusta la longitud e incluye mayúsculas, minúsculas, números y símbolos, y comprueba su fortaleza. ' +
      'Usa una contraseña distinta para cada servicio.',
    tags: ['contraseña', 'password', 'seguridad', 'generador', 'aleatorio'],
  },
  {
    category: 'seguridad',
    name: 'Generador de hashes',
    slug: 'generador-hashes',
    type: 'internal',
    componentKey: 'hash-generator',
    icon: 'hash',
    shortDescription:
      'Calcula hashes SHA-1, SHA-256, SHA-384 y SHA-512 de cualquier texto al instante.',
    description:
      'Obtén el resumen criptográfico de un texto con los algoritmos SHA más utilizados. ' +
      'El cálculo se realiza localmente en tu navegador. ' +
      'Útil para verificar integridad de datos o comparar valores sin exponer el contenido original.',
    tags: ['hash', 'sha256', 'sha1', 'sha512', 'checksum', 'seguridad'],
  },

  // ---------- Desarrollo ----------
  {
    category: 'desarrollo',
    name: 'Codificador Base64',
    slug: 'base64',
    type: 'internal',
    componentKey: 'base64',
    icon: 'binary',
    shortDescription:
      'Codifica y decodifica texto en Base64, con soporte completo para UTF-8 y variante URL-safe.',
    description:
      'Convierte texto a Base64 y viceversa en tiempo real. ' +
      'Soporta caracteres especiales y acentos (UTF-8) y el formato URL-safe usado en JWT y URLs. ' +
      'Perfecto para depurar cabeceras, tokens o datos incrustados.',
    tags: ['base64', 'codificar', 'decodificar', 'encoding', 'desarrollo'],
  },
  {
    category: 'desarrollo',
    name: 'Formateador JSON',
    slug: 'formateador-json',
    type: 'internal',
    componentKey: 'json-formatter',
    icon: 'braces',
    isFeatured: true,
    shortDescription:
      'Valida, formatea y minifica JSON, señalando la posición exacta de los errores de sintaxis.',
    description:
      'Pega cualquier JSON para embellecerlo con la indentación que prefieras o minificarlo para producción. ' +
      'Si el documento no es válido, te indica dónde está el error. ' +
      'Todo se procesa en tu navegador, así que tus datos no salen de tu equipo.',
    tags: ['json', 'formatear', 'validar', 'minificar', 'desarrollo'],
  },
  {
    category: 'desarrollo',
    name: 'Generador de UUID',
    slug: 'generador-uuid',
    type: 'internal',
    componentKey: 'uuid-generator',
    icon: 'fingerprint',
    shortDescription:
      'Genera identificadores únicos UUID v4 de forma individual o en lote, listos para copiar.',
    description:
      'Crea UUID versión 4 aleatorios con el generador criptográfico del navegador. ' +
      'Genera varios a la vez y elige mayúsculas, minúsculas o sin guiones. ' +
      'Ideal para claves primarias, datos de prueba o identificadores de recursos.',
    tags: ['uuid', 'guid', 'identificador', 'generador', 'desarrollo'],
  },

  // ---------- Recursos externos ----------
  {
    category: 'recursos-externos',
    name: 'Speedtest',
    slug: 'speedtest',
    type: 'external',
    externalUrl: 'https://www.speedtest.net',
    icon: 'gauge',
    shortDescription:
      'Mide la velocidad de descarga, subida y latencia de tu conexión a Internet.',
    description:
      'El test de velocidad de Ookla, referencia del sector para medir tu conexión. ' +
      'Comprueba si tu operador te da la velocidad contratada y detecta problemas de latencia.',
    tags: ['velocidad', 'speedtest', 'internet', 'ancho de banda', 'latencia'],
  },
  {
    category: 'recursos-externos',
    name: 'MXToolbox',
    slug: 'mxtoolbox',
    type: 'external',
    externalUrl: 'https://mxtoolbox.com',
    icon: 'mail-search',
    shortDescription:
      'Diagnostica tu correo y dominio: registros MX, SPF, DKIM, DMARC y listas negras.',
    description:
      'Conjunto de herramientas online para analizar la configuración de correo y DNS de un dominio. ' +
      'Comprueba si tu servidor aparece en listas negras y valida tus registros de autenticación de email.',
    tags: ['correo', 'email', 'mx', 'spf', 'dmarc', 'blacklist', 'dns'],
  },
  {
    category: 'recursos-externos',
    name: 'Regex101',
    slug: 'regex101',
    type: 'external',
    externalUrl: 'https://regex101.com',
    icon: 'regex',
    shortDescription:
      'Prueba y depura expresiones regulares con explicación paso a paso de cada patrón.',
    description:
      'Editor online de expresiones regulares compatible con PCRE, JavaScript, Python, Go y más. ' +
      'Resalta coincidencias en tiempo real y explica cada parte del patrón.',
    tags: ['regex', 'expresiones regulares', 'desarrollo', 'patrones'],
  },
];
