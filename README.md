# VisitaTec

Plataforma web para gestionar **visitas técnicas a empresas**: los coordinadores publican visitas, los estudiantes se inscriben con control de cupos y lista de espera, y se registra la asistencia y se generan reportes.

> README inicial. La versión final (con capturas, demo y credenciales de demostración) se completa en la tarea 5.6 del [plan de trabajo](docs/PLAN.md).

## Roles

| Rol | Qué hace |
|---|---|
| **Estudiante** | Consulta visitas publicadas, se inscribe, entra a la lista de espera si no hay cupo y cancela dentro del plazo. |
| **Coordinador** | Gestiona empresas y visitas, revisa inscritos, marca asistencia y exporta reportes. |
| **Admin** | Gestiona coordinadores y ve reportes generales. |

## Stack

- **Frontend** (`/frontend`): React + Vite + TypeScript + Tailwind.
- **Backend** (`/backend`): Node.js + Express + TypeScript, validación con Zod.
- **Base de datos:** PostgreSQL 18 con Drizzle ORM y `drizzle-kit` para migraciones.
- **Autenticación:** JWT (ADR 0002).
- **Pruebas:** Vitest (backend y frontend); las de integración usan PostgreSQL real.
- **CI:** GitHub Actions (lint, tipos, pruebas y build).
- **Local:** `docker compose` levanta PostgreSQL, backend y frontend.

## Estructura

```
backend/    API Express + TypeScript (rutas → servicios → acceso a datos)
frontend/   SPA React + Vite + TypeScript
docs/       requisitos, historias de usuario, modelo de datos, plan y ADRs
schema.dbml Esquema de la base de datos (fuente de verdad del modelo)
```

## Cómo ejecutarlo en local

Requisitos: Docker con Compose, Node.js >= 22.12 y npm.

```sh
cp .env.example .env
docker compose up
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001 (salud en `GET /health`)

### Comandos del backend (desde `/backend`)

```sh
npm install
npm run db:migrate   # aplica las migraciones a la base
npm run db:seed      # datos ficticios: admin, coordinadores, estudiantes y empresas
npm run dev          # servidor en modo desarrollo
npm test             # pruebas (las de integración necesitan DATABASE_URL)
npm run lint
npm run typecheck
npm run build
```

### Comandos del frontend (desde `/frontend`)

```sh
npm install
npm run dev
npm test
npm run lint
npm run typecheck
npm run build
```

> Todos los datos del seed son ficticios (`@visitatec.test`); no corresponden a personas ni empresas reales.

## Documentación

- [Plan de trabajo](docs/PLAN.md): fases, tareas y progreso.
- [Requisitos](docs/requisitos.md): funcionales, reglas de negocio y no funcionales.
- [Historias de usuario](docs/historias-de-usuario.md): criterios de aceptación.
- [Base de datos](docs/base-de-datos.md): diccionario de datos, integridad y decisiones de diseño.
- [Roles y permisos](docs/roles-y-permisos.md): matriz rol × recurso y cómo se aplica la autorización.
- [ADR 0001](docs/adr/0001-drizzle-orm.md): Drizzle ORM como capa de acceso a datos.
- [ADR 0002](docs/adr/0002-autenticacion.md): autenticación con JWT.

## Licencia

[MIT](LICENSE).
