# MAAT-TOOLS

Plataforma de herramientas online gratuitas (redes, seguridad y desarrollo) con panel de administración.

| Parte | Stack | Carpeta |
|---|---|---|
| Frontend | React 19 · Vite 8 · Tailwind CSS 4 · React Router 8 · lucide-react | [`frontend/`](frontend/) |
| Backend | NestJS 12 · TypeORM · SQLite · JWT | [`backend/`](backend/) |
| Contrato API | — | [`docs/API.md`](docs/API.md) |

## Puesta en marcha

```bash
npm run install:all   # instala raíz, backend y frontend
npm run dev           # backend en :3000 + frontend en :5173
```

- Web: <http://localhost:5173>
- Panel admin: <http://localhost:5173/admin>
- API: <http://localhost:3000/api>

En el primer arranque el backend crea la base de datos `backend/data/maat.sqlite` con categorías,
herramientas de ejemplo y el usuario administrador definido en `backend/.env`
(ver `backend/.env.example`; por defecto `admin@maat-tools.local` / `Admin123!` — **cámbialo**).

## Añadir herramientas

**Lo habitual — herramienta de tipo *Enlace*** (sin código): panel admin → Herramientas → Nueva.
Rellena nombre, descripción, categoría, icono o imagen y el **enlace (URL)** de la herramienta.
En la web, al hacer clic en su tarjeta (o elegirla en el buscador Ctrl+K) el visitante va
directamente a esa URL en una pestaña nueva; si alguien abre `/herramienta/<slug>`, se le
redirige automáticamente. Las visitas se cuentan igualmente.

**Avanzado — herramienta *Integrada*** (se ejecuta dentro de la web):

  1. Crea el componente en `frontend/src/tools/<clave>/<Nombre>.jsx` (recibe la prop `tool`).
  2. Regístralo en [`frontend/src/tools/registry.js`](frontend/src/tools/registry.js).
  3. En el panel admin crea la herramienta con tipo *Integrada* y selecciona esa clave.

Las categorías también se gestionan desde el panel (icono, color, orden, visibilidad).

## Estructura

```text
backend/            API NestJS (auth, categorías, herramientas, subidas, utilidades de red)
frontend/
  src/pages/        Sitio público
  src/admin/        Panel de administración (/admin)
  src/tools/        Herramientas interactivas + registro
  src/components/   UI compartida y marca
docs/API.md         Contrato entre frontend y backend
```

## Despliegue en servidor (Docker)

Requisitos: Docker con el plugin `docker compose` y git.

```bash
git clone https://github.com/vichedev/WEB_HERRAMIENTAS.git
cd WEB_HERRAMIENTAS
chmod +x install.sh
./install.sh            # menú → 1) Instalar
```

El instalador solo pregunta el puerto (por defecto **8007**; el dominio y HTTPS se configuran en Nginx Proxy Manager)
y el **correo y contraseña del administrador**. Genera `.env` con un `JWT_SECRET`
aleatorio, construye las imágenes y arranca el stack `web-herramientas`:

| Contenedor | Imagen | Función |
|---|---|---|
| `HERRAMIENTA_TOOLS_MAAT` | `maat-tools-web` (nginx:alpine) | Web en el puerto 8007 + proxy de `/api` y `/uploads` |
| `HERRAMIENTA_TOOLS_MAAT_API` | `maat-tools-api` (node:24) | API NestJS (solo red interna) |

Si existe el contenedor antiguo `HERRAMIENTA_TOOLS_MAAT` (versión vieja), el instalador ofrece eliminarlo.
La contraseña del administrador **no se guarda en `.env`**: se envía directamente a la API.

### Actualizar

Sube los cambios a GitHub y en el servidor ejecuta:

```bash
./install.sh update     # git pull + reconstruir + reiniciar (sin preguntas)
```

### Otras opciones del menú

`./install.sh admin` (cambiar correo/contraseña), `status`, `logs`, `backup`, `restore`,
`restart`, `stop`, `uninstall`. Las copias se guardan en `backups/`.

Los datos (base de datos SQLite e imágenes subidas) viven en los volúmenes Docker
`web-herramientas_maat_data` y `web-herramientas_maat_uploads`: sobreviven a actualizaciones y reinstalaciones.
