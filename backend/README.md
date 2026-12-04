# MAAT-TOOLS — Backend (NestJS)

API REST de MAAT-TOOLS. Contrato completo de rutas y modelos en [`../docs/API.md`](../docs/API.md).

- NestJS 12 (ESM) + TypeScript
- TypeORM 1.x + SQLite (`better-sqlite3`), preparado para PostgreSQL
- JWT (`@nestjs/jwt`) + roles `admin` / `editor`, contraseñas con `bcryptjs`
- Validación con `class-validator` (mensajes en español)
- Rate limiting con `@nestjs/throttler` (login 5/min, port-check 10/min por IP)

## Puesta en marcha

```bash
cd backend
npm install
cp .env.example .env      # opcional: sin .env se usan valores por defecto
npm run start:dev         # http://localhost:3000/api  (modo watch)
```

En el primer arranque se crea `data/maat.sqlite`, el usuario administrador y el
catálogo inicial (4 categorías y 15 herramientas).

**Admin por defecto:** `admin@maat-tools.local` / `Admin123!`
(configurable con `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`; solo se crea si no
existe y nunca se sobrescribe su contraseña). Cámbiala en producción.

### Scripts

| Script | Descripción |
| --- | --- |
| `npm run start:dev` | Desarrollo con recarga automática |
| `npm start` | Compila y arranca una vez |
| `npm run build` | Compila a `dist/` |
| `npm run start:prod` | Arranca `dist/main.js` (tras `build`) |
| `npm run seed` | Siembra el catálogo: crea categorías/herramientas que falten (por slug), sin duplicar |
| `npm run seed -- --update` | Además restaura el contenido original de las categorías/herramientas sembradas (no toca `views` ni registros creados desde el panel) |
| `npm run lint` / `npm run format` | oxlint / prettier |

## Configuración (`.env`)

Ver [`.env.example`](.env.example). Variables principales:

| Variable | Por defecto | Notas |
| --- | --- | --- |
| `PORT` | `3000` | |
| `CORS_ORIGIN` | `http://localhost:5173` | Lista separada por comas |
| `JWT_SECRET` | secreto de desarrollo | **Obligatorio en producción** (se avisa en el log si falta) |
| `JWT_EXPIRES_IN` | `7d` | |
| `TRUST_PROXY` | `true` | Ver “Producción” |
| `DB_TYPE` | `better-sqlite3` | o `postgres` |
| `DB_PATH` | `data/maat.sqlite` | Relativo a `backend/` |
| `DATABASE_URL` | — | Solo con `DB_TYPE=postgres` |
| `DB_SYNCHRONIZE` | `true` | Ver “Base de datos” |
| `SEED_ON_BOOT` | `true` | Siembra al arrancar si no hay categorías |
| `DNS_SERVERS` | sistema (+ respaldo 1.1.1.1/8.8.8.8) | Para `/api/utils/dns` |
| `FRONTEND_DIST` | `../frontend/dist` | Build del frontend a servir |

## Base de datos

Toda la configuración está en `src/database/database.module.ts`.

- **SQLite** (por defecto): el archivo se crea en `DB_PATH`.
- **PostgreSQL**: `npm i pg` y define `DB_TYPE=postgres` y
  `DATABASE_URL=postgres://usuario:clave@host:5432/maat_tools`. Las entidades usan tipos
  portables (`varchar`, `text`, `int`, `boolean`, `simple-json`).
- **`synchronize: true`**: TypeORM crea/actualiza las tablas a partir de las entidades en
  cada arranque. Es cómodo en esta fase, pero en producción conviene desactivarlo
  (`DB_SYNCHRONIZE=false`) y pasar a migraciones de TypeORM.

## Archivos subidos

`POST /api/admin/upload` guarda imágenes (png, jpg, webp, svg, gif; máx. 5 MB) en
`backend/uploads/` con nombre aleatorio y se sirven en `/uploads/<archivo>` (fuera de
`/api`). Se envían con `X-Content-Type-Options: nosniff` y una CSP restrictiva para que un
SVG no pueda ejecutar scripts. Haz copia de seguridad de `uploads/` y `data/`.

## Producción

```bash
npm run build                    # en backend/ (y `npm run build` en frontend/)
NODE_ENV=production JWT_SECRET=... npm run start:prod
```

- Si existe `../frontend/dist/index.html`, el backend sirve el frontend como SPA
  (cualquier ruta GET que no sea `/api/*` ni `/uploads/*` devuelve `index.html`).
- **`TRUST_PROXY`**: con `true` se confía en `X-Forwarded-For` de cualquiera. Detrás de un
  único proxy inverso (nginx, Caddy…) usa `TRUST_PROXY=1`; si el backend está expuesto
  directamente usa `TRUST_PROXY=false`. Si no, un cliente podría falsear su IP y saltarse
  el rate limiting.
- `/api/utils/port-check` rechaza IPs privadas, loopback, link-local, CGNAT, multicast y
  reservadas (también en forma IPv4-mapped / NAT64) para que el servidor no se use contra
  redes internas. Conecta siempre a la IP ya resuelta (evita DNS rebinding).

## Estructura

```text
src/
  main.ts                 arranque: prefijo /api, CORS, ValidationPipe, /uploads, trust proxy
  app.module.ts           módulo raíz + /api/health + SPA opcional
  catalog.module.ts       categorías + herramientas + panel (stats, upload)
  seed.ts                 CLI de `npm run seed`
  paths.ts                rutas absolutas (raíz del backend, uploads)
  config/                 configuración y valores por defecto
  database/               TypeORM (SQLite / Postgres)
  auth/                   login, /me, JwtAuthGuard, RolesGuard, @Roles, @CurrentUser
  users/                  entidad User + CRUD /api/admin/users (solo admin)
  categories/             entidad, DTOs, servicio, rutas públicas y admin
  tools/                  entidad, DTOs, servicio, rutas públicas y admin
  admin/                  /api/admin/stats y /api/admin/upload
  utils/                  my-ip, port-check, dns, geoip
  seed/                   datos iniciales y SeedService
  common/                 slug, validación, IPs, throttler
```
