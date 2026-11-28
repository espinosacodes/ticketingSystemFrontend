# Informe de Funcionalidades — CineReserva Frontend

**Materia:** Computación en Internet III — Universidad Icesi  
**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Axios · Zustand · Vitest · Playwright

---

## 1. Arquitectura y principios de diseño

El proyecto sigue una arquitectura por capas basada en componentes y principios **SOLID**, donde cada carpeta tiene una responsabilidad única:

- `src/interfaces/`: Contratos TypeScript espejo de entidades y DTOs de la API.
- `src/lib/`: Cliente HTTP Axios con interceptores, normalización de errores (`ApiError`), manejo de cookies de sesión, validadores y formateadores.
- `src/services/`: 9 servicios HTTP desacoplados (`auth`, `users`, `roles`, `movies`, `rooms`, `showtimes`, `seat-holds`, `reservations`, `tickets`).
- `src/store/`: Gestión centralizada del estado con **Zustand**.
- `src/components/`: Librería UI reutilizable (`ui/`), layouts y control de visibilidad por rol (`layout/`), y componentes de dominio (`domain/`).
- `src/app/` y `src/proxy.ts`: Rutas delgadas de App Router y protección de rutas en servidor.

---

## 2. Funcionalidades implementadas

### Públicas y Cliente (`customer`)
- **Catálogo y Cartelera (`/` y `/showtimes`)**: Búsqueda por título con *debounce*, filtro por género, paginación contra la API y filtros de funciones por película, sala y rango de fechas.
- **Mapa de Asientos en Vivo (`/showtimes/[id]`)**: Visualización diferenciada de asientos `NORMAL` y `VIP` y estados (`AVAILABLE`, `HELD` propio/ajeno, `OCCUPIED`) con actualización automática cada 4 segundos (*smart polling* + revalidación al enfocar ventana).
- **Bloqueo Temporal y Confirmación**: Bloqueo atómico de asientos por 5 minutos con cronómetro regresivo, liberación voluntaria antes de expirar y confirmación de reserva con generación de boletas digitales.
- **Boletas Digitales e Historial (`/my-reservations` y `/reservations/[id]`)**: Visualización de tickets con código único UUID copiable y código **QR** escaneable, además de búsqueda directa de reserva por UUID.
- **Perfil y Seguridad 2FA (`/profile`)**: Edición de datos personales, cambio de contraseña y activación/desactivación de autenticación en dos pasos (TOTP con QR).

### Personal de Taquilla (`counter`)
- **Check-in en Puerta (`/counter/check-in`)**: Consulta previa de boleta por UUID y validación atómica (`POST /tickets/validate/:code`) con restricción opcional de función. Muestra feedback visual inmediato para acceso permitido, boleta ya utilizada (`409` con hora de ingreso) o acceso denegado (`400`/`404`), junto con el historial de la sesión.
- **Monitor de Funciones (`/counter/showtimes`)**: Porcentaje de ocupación en vivo y vista de mapa de sala en modo solo lectura.

### Administración (`admin`)
- **Reporte de Ocupación y Ventas (`/admin`)**: KPIs globales y tabla paginada por función consolidando sillas vendidas, disponibles, porcentaje de ocupación e ingresos en COP.
- **CRUDs Completos con Paginación y Validación**:
  - **Películas (`/admin/movies`)**: Crear, listar paginado, buscar, editar y eliminar.
  - **Salas (`/admin/rooms`)**: Crear, editar y eliminar con diseñador visual interactivo para marcar filas o asientos VIP.
  - **Funciones (`/admin/showtimes`)**: Programar, editar y eliminar horarios asociando película, sala y precio.
  - **Usuarios y Roles (`/admin/users` y `/admin/roles`)**: Crear cuentas de personal, asignar o reemplazar roles (`PATCH /users/:id/roles`), activar/desactivar cuentas y administrar el catálogo de roles.
- **Feedback sin `window.alert()`**: Toda validación, error de API y confirmación destructiva se presenta mediante `AlertBanner`, notificaciones `ToastList` y `ConfirmDialog`.

---

## 3. Autenticación (JWT + 2FA)

1. **Inicio de sesión y registro**: `useAuthStore` consume `/auth/login` y `/auth/register`. Al autenticarse, almacena el `accessToken` JWT y sincroniza cookies (`cinereserva_token` y `cinereserva_roles`) con expiración de 2 horas.
2. **Doble factor (TOTP)**: Si el usuario tiene 2FA activo, el backend responde `{ requiresTwoFactor: true, tempToken }`; la UI cambia automáticamente al paso de código de 6 dígitos y envía el `tempToken` en el header `Authorization` hacia `/auth/2fa/authenticate`.
3. **Interceptor HTTP**: `httpClient` adjunta automáticamente el Bearer token en cada petición, normaliza las respuestas de `HttpExceptionFilter` en `ApiError` y, ante un `401` por sesión expirada, ejecuta un cierre de sesión limpio y redirige a `/login`.

---

## 4. Autorización basada en roles (RBAC)

La autorización opera en **tres capas sincronizadas**:
1. **Servidor (`src/proxy.ts`)**: Intercepta rutas protegidas (`/profile`, `/my-reservations`, `/reservations/*`, `/counter/*`, `/admin/*`), verifica vigencia del JWT y redirige a `/login?from=...` si no hay sesión válida o a `/unauthorized` si el rol no corresponde.
2. **Cliente (`useRequireRole`)**: Valida los roles reales hidratados desde `GET /users/me` antes de renderizar los layouts de `/admin` y `/counter`.
3. **Interfaz (`RoleGate` y `AppProviders`)**: Muestra u oculta enlaces de navegación (`Taquilla`, `Administración`, `Mis Reservas`) y acciones según el rol del usuario.

---

## 5. Gestión centralizada del estado (Zustand)

Se dividió el estado global en cuatro stores enfocados:
- **`useAuthStore`**: Usuario autenticado, token JWT, `tempToken` de 2FA, verificación de roles (`hasRole`, `hasAnyRole`) e hidratación de perfil.
- **`useCatalogStore`**: Estado de datos principales de cartelera (películas paginadas, filtros, salas y funciones).
- **`useBookingStore`**: Mapa de asientos en vivo, selección local, recuperación de bloqueos activos propios, confirmación de reserva y persistencia en `localStorage` del historial de IDs de reserva por usuario.
- **`useUiStore`**: Cola global de notificaciones Toast con cierre automático y limpieza de temporizadores.

---

## 6. Pruebas automatizadas y despliegue (CI/CD)

- **Unitarias (Vitest + React Testing Library)**: Validadores, formateadores, componentes UI reutilizables (`Button`, `Pagination`, `AlertBanner`, `RoleGate`, `SeatMapGrid`), stores de Zustand y servicios Axios.
- **E2E (Playwright)**: Redirección de rutas protegidas, login/validación, transición 2FA, bloqueo RBAC (`/unauthorized`), navegación de cartelera y check-in en taquilla.
- **CI/CD (GitHub Actions + Vercel)**: El pipeline `.github/workflows/ci-cd.yml` ejecuta `typecheck`, `lint`, unit tests, build de producción y E2E, desplegando automáticamente a Vercel en la rama `main`.
