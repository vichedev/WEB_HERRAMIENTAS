# MAAT-TOOLS — Contrato de API

Backend NestJS en `http://localhost:3000`, todas las rutas con prefijo `/api`.
En desarrollo, Vite (`http://localhost:5173`) hace proxy de `/api` y `/uploads` al backend,
así que el frontend siempre usa rutas relativas (`/api/...`, `/uploads/...`).

Todas las respuestas son JSON. Fechas en ISO 8601. IDs numéricos (enteros autoincrementales).
Errores: formato estándar de NestJS `{ statusCode, message, error }` (`message` puede ser string o string[]).

## Modelos

### Category
```json
{
  "id": 1,
  "name": "Redes",
  "slug": "redes",
  "description": "Herramientas para administrar y diagnosticar redes",
  "icon": "network",          // nombre de icono lucide en kebab-case
  "color": "#0ea5e9",          // hex
  "order": 0,
  "isActive": true,
  "toolCount": 4,              // solo en listados; cuenta herramientas activas (público) o todas (admin)
  "createdAt": "...",
  "updatedAt": "..."
}
```

### Tool
```json
{
  "id": 1,
  "name": "Generador IPv6",
  "slug": "generador-ipv6",
  "shortDescription": "Genera direcciones IPv6 aleatorias",   // máx. 160
  "description": "Texto largo en markdown simple",              // puede ser ""
  "icon": "globe",                 // icono lucide en kebab-case
  "imageUrl": "/img/herramientas/ipv6.png",   // nullable
  "type": "internal",              // "internal" | "external"
  "componentKey": "ipv6-generator", // obligatorio si type=internal; null si external
  "externalUrl": null,              // obligatorio si type=external; null si internal
  "badge": "Nuevo",                 // nullable, texto corto libre
  "tags": ["ipv6", "red"],          // string[]
  "isFeatured": true,
  "isActive": true,
  "order": 0,
  "views": 0,
  "categoryId": 1,
  "category": { "id": 1, "name": "Redes", "slug": "redes", "icon": "network", "color": "#0ea5e9" },
  "createdAt": "...",
  "updatedAt": "..."
}
```

### User (admin)
```json
{ "id": 1, "email": "admin@maat-tools.local", "name": "Administrador", "role": "admin", "createdAt": "..." }
```
`role`: `"admin"` (todo) | `"editor"` (categorías y herramientas, sin gestión de usuarios).
Nunca se devuelve `passwordHash`.

## Rutas públicas

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | `{ status: "ok" }` |
| GET | `/api/categories` | Categorías activas ordenadas por `order`, con `toolCount` (herramientas activas). |
| GET | `/api/categories/:slug` | `{ ...category, tools: Tool[] }` solo herramientas activas. 404 si no existe o está inactiva. |
| GET | `/api/tools` | Herramientas activas (con `category`). Query opcional: `category` (slug), `featured=true`, `search` (busca en name, shortDescription y tags), `limit`. Orden: `order` ASC, `name` ASC. Excluye herramientas cuya categoría está inactiva. |
| GET | `/api/tools/:slug` | Herramienta activa con `category`. 404 si no existe. |
| POST | `/api/tools/:slug/view` | Incrementa `views`. Respuesta `{ views: number }`. |
| GET | `/api/utils/my-ip` | `{ ip: string, userAgent: string }` (respeta `X-Forwarded-For`). |
| POST | `/api/utils/port-check` | Body `{ host: string, ports: number[] }` (máx. 20 puertos, 1–65535). Prueba conexión TCP con timeout de 2 s. Respuesta `{ host, resolvedIp, results: [{ port, open: boolean, service: string o null, ms: number o null }] }`. Con límite de peticiones (10/min por IP). Rechaza (400) direcciones privadas, loopback, link-local y multicast. |
| GET | `/api/utils/geoip?ip=8.8.8.8` | Geolocalización (proxy a un servicio público gratuito, p. ej. ipwho.is). Sin `ip` usa la IP del cliente. Respuesta normalizada `{ ip, type, country, countryCode, region, city, latitude, longitude, isp, org, asn, timezone }`. 400 si la IP no es válida; 502 si el proveedor falla. Caché en memoria de 10 min. |
| GET | `/api/utils/dns?name=example.com&type=A` | Consulta DNS. `type` ∈ A, AAAA, MX, TXT, NS, CNAME. Respuesta `{ name, type, records: any[] }`. |

## Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Body `{ email, password }` → `{ accessToken, user }`. 401 si las credenciales no son válidas. |
| GET | `/api/auth/me` | Header `Authorization: Bearer <token>` → `User`. |

JWT con expiración de 7 días. El frontend guarda el token en `localStorage` con la clave `maat_token`.

## Rutas de administración (requieren Bearer JWT)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/admin/stats` | `{ totalTools, activeTools, featuredTools, totalCategories, totalViews, topTools: [{id,name,slug,views}], toolsByCategory: [{ id, name, color, count }], recentTools: Tool[] (5 últimas) }` |
| GET | `/api/admin/categories` | Todas (incluidas inactivas), con `toolCount`. |
| POST | `/api/admin/categories` | Crear. Body: `name` (obligatorio), `slug?` (se genera desde `name` si falta), `description?`, `icon?` (por defecto "folder"), `color?` (por defecto "#f97316"), `order?`, `isActive?`. 409 si el slug ya existe. |
| PATCH | `/api/admin/categories/:id` | Actualización parcial. |
| DELETE | `/api/admin/categories/:id` | 409 si tiene herramientas asociadas. Respuesta `{ success: true }`. |
| GET | `/api/admin/tools` | Todas (incluidas inactivas), con `category`. Query opcional: `category` (id), `search`. |
| GET | `/api/admin/tools/:id` | Una herramienta. |
| POST | `/api/admin/tools` | Crear. Obligatorios: `name`, `shortDescription`, `categoryId`, `type`. `slug?` se genera desde `name`. Validación: internal ⇒ `componentKey` obligatorio; external ⇒ `externalUrl` obligatorio (URL válida). |
| PATCH | `/api/admin/tools/:id` | Actualización parcial (misma validación aplicada al resultado). |
| DELETE | `/api/admin/tools/:id` | `{ success: true }` |
| POST | `/api/admin/upload` | multipart/form-data, campo `file` (imágenes png/jpg/webp/svg/gif, máx. 5 MB) → `{ url: "/uploads/<archivo>" }` |
| GET | `/api/admin/users` | Solo rol admin. |
| POST | `/api/admin/users` | Solo admin. `{ email, name, password (mín. 8), role }` |
| PATCH | `/api/admin/users/:id` | Solo admin. Campos parciales; `password` opcional. |
| DELETE | `/api/admin/users/:id` | Solo admin. No puede borrarse a sí mismo (400). |

## Herramientas internas (`componentKey`)

Las herramientas `internal` se renderizan en el frontend mediante un registro
(`frontend/src/tools/registry.js`) que asocia `componentKey` → componente React.
Para añadir una herramienta interna nueva: crear el componente, registrarlo, y darla de alta
desde el panel admin con ese `componentKey`. Las herramientas `external` solo necesitan el panel.

Claves iniciales:
`ipv6-generator`, `ip-geolocation`, `port-checker`, `my-ip`, `subnet-calculator`,
`dns-lookup`, `password-generator`, `base64`, `json-formatter`, `uuid-generator`,
`hash-generator`, `mac-lookup-format`.
