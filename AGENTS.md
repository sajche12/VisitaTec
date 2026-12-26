# VisitaTec: instrucciones para el agente

Plataforma web para gestionar visitas técnicas: los coordinadores publican visitas a empresas, los estudiantes se inscriben con control de cupos y lista de espera, y se registra asistencia y se generan reportes.

## Antes de cualquier tarea

1. Lee `docs/PLAN.md` y trabaja **solo** en la tarea que se te indique.
2. Consulta los documentos relevantes antes de escribir código:
   - `docs/requisitos.md` (RF, RN, RNF) y `docs/historias-de-usuario.md` (criterios de aceptación).
   - `docs/base-de-datos.md` y `schema.dbml` (modelo de datos y reglas de integridad).
   - `docs/adr/` (decisiones ya tomadas; no las contradigas sin avisar).
3. Si la tarea contradice la documentación o es ambigua, **pregunta antes de implementar**.

## Stack

- **Estructura:** monorepo ligero de **dos carpetas** (`/backend` y `/frontend`), cada una con su propio `package.json`; sin gestor de workspaces. Gestor de paquetes: **npm**.
- **Frontend** (`/frontend`): React + Vite + TypeScript + Tailwind.
- **Backend** (`/backend`): Node.js + Express + TypeScript.
- **Autenticación:** **JWT** (access token corto enviado en `Authorization: Bearer`), según ADR 0002.
- **Base de datos:** PostgreSQL con **Drizzle ORM** y `drizzle-kit` para migraciones.
- **Validación:** Zod. **Pruebas:** Vitest (backend y frontend).
- **Local:** `docker compose up` levanta PostgreSQL y los servicios.
- **Idioma del README:** español.

## Comandos

> Se confirman al terminar la tarea T-01 (entorno local): **pendientes de verificación** de `npm install`, `lint`, `typecheck` y `test` en `/backend` y `/frontend` (el registro npm no fue accesible desde el entorno del agente). Los comandos de abajo son los declarados en cada `package.json`.

- Instalar y levantar todo: `cp .env.example .env` y `docker compose up` (no verificado por el agente).
- Migraciones: `npm run db:generate` y `npm run db:migrate` (llegan en la tarea 0.5).
- En `/backend` y `/frontend`: `npm install` una vez, luego `npm run dev`, `npm run build`, `npm test`, `npm run lint`, `npm run typecheck` (no verificados aún).

## Flujo de Git (GitHub Flow)

- **Nunca** hagas commit directo a `main`. Una rama por tarea: `feat/...`, `fix/...`, `docs/...`, `chore/...`.
- Commits pequeños en **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`), citando el requisito: `feat(enrollments): promote waitlist on cancel (RF-15)`.
- Un PR por funcionalidad, con descripción, requisitos cubiertos y pruebas.

## Reglas de código

- TypeScript estricto. Sin `any` salvo con comentario que lo justifique.
- Toda entrada de la API se valida con Zod. Las consultas son parametrizadas (Drizzle), nunca SQL concatenado.
- **Autorización siempre en el backend**, nunca solo ocultando botones. Roles: `student`, `coordinator`, `admin`.
- **RN-09:** un coordinador solo accede a las visitas con `created_by` igual a su id. Esto se aplica en **un solo lugar** reutilizable (no copiar el filtro en cada endpoint). Si intenta acceder a una visita ajena, responde `404`.
- Capas: rutas (HTTP) → servicios (reglas de negocio) → acceso a datos. La lógica de negocio vive en servicios, no en rutas ni en componentes.
- El backend valida el **JWT** en un middleware de autenticación y luego autoriza por rol (RF-03). El token se envía en `Authorization: Bearer`. Verifica `is_active` en la base de datos, no solo la firma. Nunca pongas `password_hash` en el payload.
- Errores con códigos HTTP correctos y mensajes claros. Nunca devuelvas `password_hash`.
- Código, nombres, commits y comentarios en **inglés**. Documentación en **español**.

## Base de datos (reglas críticas)

- El esquema de `schema.dbml` es la referencia. Si el código lo cambia, actualiza `schema.dbml` y `docs/base-de-datos.md` en el mismo PR.
- **Migraciones solo con `drizzle-kit generate` + `migrate`.** No uses `push` ni edites la base a mano: `push` no detecta cambios en las restricciones `CHECK`.
- Respeta las restricciones declaradas: `CHECK` de fechas y cupo, y el índice único parcial `uq_enrollments_active_per_student_visit` (`WHERE status <> 'cancelled'`).
- **Cupos (RN-01, RNF-02):** inscribir, cancelar y promover desde la lista de espera ocurren dentro de una transacción que bloquea la fila de la visita con `SELECT ... FOR UPDATE`. Nunca cuentes cupos fuera de esa transacción.
- No se borran filas de negocio; se desactivan o cambian de estado.

## Pruebas

- Toda historia con criterios de aceptación tiene pruebas que los cubren.
- Las pruebas de integración usan **PostgreSQL real** (contenedor), no mocks de la base de datos.
- La prueba de concurrencia de RNF-02 (50 inscripciones simultáneas al último cupo) es obligatoria antes de dar por terminada la HU-11.

## Definición de terminado

Una tarea está lista solo si: compila, pasan lint, tipos y pruebas, hay pruebas para la lógica nueva, la documentación afectada está actualizada y el progreso quedó marcado en `docs/PLAN.md`.

## Seguridad

- Secretos solo en `.env` (ignorado por git). Mantén `.env.example` actualizado y sin valores reales.
- Solo datos ficticios en semillas, pruebas y ejemplos.
- Contraseñas con hash (argon2 o bcrypt). Límite de peticiones en autenticación. CORS restringido.

## Qué NO hacer

- No instales dependencias nuevas sin explicar por qué y qué alternativas consideraste.
- No cambies el alcance, el modelo de datos ni el stack sin avisar antes.
- No marques algo como hecho si no lo ejecutaste y verificaste.
- No toques archivos fuera del alcance de la tarea.
- No hagas refactors "de paso" que no estén pedidos.
