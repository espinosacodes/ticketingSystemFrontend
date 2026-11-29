# CineReserva Frontend (Next.js)

Aplicación web frontend construida con **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Axios** y **Zustand** para consumir la API REST de **CineReserva (NestJS)**.

## Live deployment

| What | URL |
|---|---|
| Frontend (Cloudflare Workers) | https://cinereserva-web.santiagoespinosagiraldo1.workers.dev |
| API (Cloudflare Containers) | https://cinereserva-api.santiagoespinosagiraldo1.workers.dev/api |
| Swagger | https://cinereserva-api.santiagoespinosagiraldo1.workers.dev/api |
| Backend repo | https://github.com/AlejandroMurillo1/TicketingSystem |

Production demo accounts use the same emails as the local seed, with non-default passwords shared privately by the team.

## Requisitos previos

- **Node.js** 22+
- **pnpm** 10+
- Backend de CineReserva en ejecución local (`http://localhost:3000/api`) o apuntando a producción (`https://cinereserva-api.santiagoespinosagiraldo1.workers.dev/api`).

## Instalación y ejecución local

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

La aplicación estará disponible en **http://localhost:3001**.

> Para apuntar a la API desplegada en Cloudflare, cambia `NEXT_PUBLIC_API_URL` en `.env.local` a `https://cinereserva-api.santiagoespinosagiraldo1.workers.dev/api`.

## Cuentas de prueba (creadas por el seed del backend)

| Rol | Correo | Contraseña (local) |
|---|---|---|
| `admin` | `admin@cinereserva.com` | `Admin123` |
| `counter` | `counter@cinereserva.com` | `Counter123` |
| `customer` | `customer@cinereserva.com` | `Customer123` |

## Guía rápida para probar cada funcionalidad

1. **Autenticación y 2FA**:
   - Ingresa a `/register` para crear un cliente o `/login` con cualquiera de las cuentas demo.
   - En `/profile`, actualiza datos personales/contraseña y activa **2FA (TOTP)** escaneando el QR con Google Authenticator o Authy. Al volver a iniciar sesión se solicitará el código de 6 dígitos.
2. **Cartelera y Reservas (Cliente)**:
   - En `/` busca películas por título/género con paginación y abre `/movies/[id]` o `/showtimes` para filtrar funciones por película, sala y fecha.
   - En `/showtimes/[id]` selecciona asientos `NORMAL` o `VIP`, bloquéalos temporalmente por **5 minutos**, libera individualmente si deseas o confirma la compra para ver tus boletas con QR en `/reservations/[id]` y tu historial en `/my-reservations`.
3. **Taquilla / Check-in (Counter o Admin)**:
   - En `/counter/check-in` pega el código UUID de una boleta para consultarla o validarla en puerta (`ACCESO PERMITIDO` / `409 BOLETA YA UTILIZADA`).
   - En `/counter/showtimes` monitorea la ocupación en vivo y abre el mapa de cada sala.
4. **Administración y Reportes (Admin)**:
   - En `/admin` revisa el reporte consolidado de ocupación e ingresos por función.
   - Usa el menú lateral para los CRUDs completos con paginación: **Películas** (`/admin/movies`), **Salas con diseñador VIP** (`/admin/rooms`), **Funciones** (`/admin/showtimes`), **Usuarios y asignación de roles** (`/admin/users`) y **Roles** (`/admin/roles`).

## Scripts y pruebas

```bash
pnpm typecheck   # Verificación estricta de TypeScript
pnpm lint        # ESLint (Next.js + React 19)
pnpm test        # Pruebas unitarias (Vitest + Testing Library)
pnpm test:e2e    # Pruebas End-to-End (Playwright)
pnpm build       # Build de producción
```

## Production (Cloudflare Workers)

- Frontend: https://cinereserva-web.santiagoespinosagiraldo1.workers.dev
- API: https://cinereserva-api.santiagoespinosagiraldo1.workers.dev/api

The app runs as its own Worker (`cinereserva-web`) through [OpenNext](https://opennext.js.org/cloudflare).
`NEXT_PUBLIC_API_URL` is inlined at build time from `.env.production`; override it in the shell if the API moves.

```bash
pnpm exec wrangler login   # account set in wrangler.jsonc
pnpm preview               # OpenNext build + local Worker
pnpm deploy                # OpenNext build + deploy to Cloudflare
```

## Despliegue y CI/CD

El flujo `.github/workflows/ci-cd.yml` ejecuta `typecheck`, `lint`, pruebas unitarias, `build` y pruebas E2E con Playwright en cada push/PR, y despliega automáticamente a **Vercel** en `main` configurando los secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` (y la variable `NEXT_PUBLIC_API_URL`).
