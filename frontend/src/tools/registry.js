import { lazy } from 'react'

/*
  REGISTRO DE HERRAMIENTAS INTERNAS
  componentKey (el mismo que se guarda en la BD) -> { name, component }
  Cada componente recibe la prop { tool } (objeto Tool de la API) y renderiza SOLO el cuerpo
  interactivo de la herramienta (la página ya pinta título, descripción y migas de pan).
  Para añadir una herramienta: crea src/tools/<key>/<Nombre>.jsx y añade una línea aquí.
  Los componentes se cargan bajo demanda: envuélvelos en <Suspense>.
*/
export const TOOL_REGISTRY = {
  'ipv6-generator': { name: 'Generador IPv6', component: lazy(() => import('./ipv6-generator/Ipv6Generator.jsx')) },
  'ip-geolocation': { name: 'Geolocalización de IP', component: lazy(() => import('./ip-geolocation/IpGeolocation.jsx')) },
  'port-checker': { name: 'Comprobador de puertos', component: lazy(() => import('./port-checker/PortChecker.jsx')) },
  'my-ip': { name: '¿Cuál es mi IP?', component: lazy(() => import('./my-ip/MyIp.jsx')) },
  'subnet-calculator': { name: 'Calculadora de subredes', component: lazy(() => import('./subnet-calculator/SubnetCalculator.jsx')) },
  'dns-lookup': { name: 'Consulta DNS', component: lazy(() => import('./dns-lookup/DnsLookup.jsx')) },
  'mac-lookup-format': { name: 'Formateador de MAC', component: lazy(() => import('./mac-lookup-format/MacFormatter.jsx')) },
  'password-generator': { name: 'Generador de contraseñas', component: lazy(() => import('./password-generator/PasswordGenerator.jsx')) },
  'hash-generator': { name: 'Generador de hashes', component: lazy(() => import('./hash-generator/HashGenerator.jsx')) },
  'base64': { name: 'Codificador Base64', component: lazy(() => import('./base64/Base64Tool.jsx')) },
  'json-formatter': { name: 'Formateador JSON', component: lazy(() => import('./json-formatter/JsonFormatter.jsx')) },
  'uuid-generator': { name: 'Generador de UUID', component: lazy(() => import('./uuid-generator/UuidGenerator.jsx')) },
}

export const TOOL_KEYS = Object.keys(TOOL_REGISTRY)
export const getToolComponent = (key) => TOOL_REGISTRY[key]?.component ?? null
