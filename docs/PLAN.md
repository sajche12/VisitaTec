# Plan de trabajo de VisitaTec

> Documento vivo. Es la fuente de verdad del progreso: al terminar una tarea se marca aquí, en el mismo PR que la cierra.

**Meta:** MVP desplegado, con documentación y pruebas, en 4 a 6 semanas.
**Estimación por tamaño:** S ≈ medio día, M ≈ 1 a 2 días, L ≈ 3 días o más.
**Referencias:** historias en [`historias-de-usuario.md`](./historias-de-usuario.md), requisitos en [`requisitos.md`](./requisitos.md).

## Cómo trabajar cada tarea con el agente

1. Rama nueva desde `main`: `feat/<tarea>`.
2. Modo **Plan**: pedir que proponga el enfoque y los archivos que tocará. Revisar antes de aprobar.
3. Modo **Work**: fijar el objetivo con `/goal`, por ejemplo:
   `/goal Implementar HU-11a: servicio transaccional de inscripción con pruebas de los criterios de aceptación. Terminar cuando lint, tipos y pruebas pasen.`
4. Revisar los cambios (diff) y las pruebas antes de hacer commit.
5. PR, CI en verde, *squash merge*, marcar la casilla aquí.
6. Si la sesión se alarga, usar `/relay` para continuar en una sesión nueva sin perder el estado.

---

## Fase 0: Cimientos (semana 1)

- [x] **0.1** Repositorio público en GitHub: README inicial, licencia, `.gitignore`, `.env.example`, protección de `main`. Copiar `docs/` y `schema.dbml`.
- [~] **0.2** *(omitida)* `AGENTS.md` en la raíz y reglas del repositorio de Codewhale (`.codewhale/constitution.json`, generado con `/setup` y revisado).
- [x] **0.3** ADR 0001 (Drizzle, ya redactado) y ADR 0002 (autenticación con JWT, ya redactado).
- [x] **0.4** **T-01** Entorno local: `docker compose` con PostgreSQL, esqueleto de backend (Express + TS) con `GET /health`, esqueleto de frontend (Vite + React + TS + Tailwind).
- [x] **0.5** Esquema Drizzle: tablas, enums, `CHECK` e índice único parcial según `schema.dbml`. Primera migración generada y aplicada.
- [x] **0.6** **T-03** Seed: admin inicial, coordinadores, estudiantes y empresas ficticios.
- [x] **0.7** **T-02** CI en GitHub Actions: lint, tipos y pruebas en cada PR, contra PostgreSQL real.
- [x] **0.8** Prueba que verifica las restricciones de base de datos (`CHECK` e índice parcial rechazan datos inválidos).

**Hecho cuando:** `docker compose up` levanta todo, CI está en verde y existe al menos una prueba de integración contra la base real.

## Fase 1: Identidad (semana 1 a 2)

- [x] **1.1** HU-01 Registro de estudiante (RF-01, RNF-04).
- [x] **1.2** HU-02 Inicio y cierre de sesión, con límite de peticiones (RF-02, RNF-07).
- [x] **1.3** HU-03 Middleware de autenticación y autorización por rol, con pruebas por rol y endpoint (RF-03, RNF-05).
- [x] **1.4** HU-04 Admin gestiona coordinadores (RF-04).
- [x] **1.5** Pantallas: registro, inicio de sesión y navegación según rol.
- [x] **1.6** `docs/roles-y-permisos.md`: matriz rol × recurso.

## Fase 2: Catálogo (semana 2 a 3)

- [ ] **2.1** HU-07 CRUD de empresas (RF-07).
- [ ] **2.2** HU-08 Crear visita en borrador (RF-08).
- [ ] **2.3** HU-09a Editar visita y validar cupo mínimo (RF-10).
- [ ] **2.4** HU-09b Máquina de estados de la visita, incluida la cancelación en cascada (RF-09, RN-06).
- [ ] **2.5** Filtro por propietario reutilizable (RN-09) con pruebas de acceso entre coordinadores.
- [ ] **2.6** HU-10 Listado y filtros de visitas para estudiantes (RF-11).
- [ ] **2.7** Pantallas de coordinador (empresas y visitas) y de estudiante (catálogo y detalle).

## Fase 3: Núcleo del negocio (semana 3 a 4)

> Es la parte de mayor valor del proyecto. Se hace con calma y con pruebas primero.

- [ ] **3.1** HU-11a Servicio transaccional de inscripción: bloqueo de la visita, cupo, lista de espera, validaciones (RF-12, RF-13, RN-01 a RN-03).
- [ ] **3.2** **Prueba de concurrencia** de 50 inscripciones simultáneas al último cupo (RNF-02).
- [ ] **3.3** HU-11b Endpoint y pantalla de inscripción.
- [ ] **3.4** HU-12a Cancelación con límite de horas y promoción automática desde la lista de espera, todo en una transacción (RF-14, RF-15, RN-04, RN-05).
- [ ] **3.5** HU-12b Pruebas: reordenamiento de la cola, cancelación desde la espera, cancelación fuera de plazo.
- [ ] **3.6** HU-13 "Mis inscripciones" con posición en la lista de espera (RF-16).
- [ ] **3.7** ADR 0003: estrategia de concurrencia (bloqueo pesimista y alternativas descartadas).

## Fase 4: Operación (semana 4 a 5)

- [ ] **4.1** HU-15 Inscritos de una visita (confirmados y en espera), respetando RN-09 (RF-18).
- [ ] **4.2** HU-16 Marcar asistencia con sus validaciones (RF-19, RN-07).
- [ ] **4.3** HU-17 Exportar CSV con codificación compatible con Excel (RF-20).
- [ ] **4.4** Pantallas de gestión de visita: inscritos, asistencia y exportación.

## Fase 5: Despliegue y presentación (semana 5 a 6)

- [ ] **5.1** **T-04** Despliegue automático desde `main`: frontend (Vercel, Netlify o Cloudflare Pages), backend (Render) y base de datos (Neon). Variables de entorno configuradas.
- [ ] **5.2** Indicador de carga por arranque en frío del backend (RNF-03).
- [ ] **5.3** **T-05** API documentada con OpenAPI en `/docs` (RNF-14).
- [ ] **5.4** Documentación restante: `arquitectura.md` (Mermaid), `pruebas.md`, `despliegue.md`, `seguridad.md`.
- [ ] **5.5** Revisión de accesibilidad y vista móvil de las pantallas principales (RNF-15, RNF-16).
- [ ] **5.6** README final: descripción, demo, capturas o GIF, stack, cómo correrlo, enlaces a la documentación.
- [ ] **5.7** Credenciales de demostración documentadas (datos ficticios) y repositorio fijado (*pin*) en el perfil de GitHub.
- [ ] **5.8** Actualizar el CV con el proyecto, el enlace a la demo y al repositorio.

## Fase 6: Deseables y opcionales (si hay tiempo)

- [ ] **6.1** HU-05 Editar perfil y contraseña (S).
- [ ] **6.2** HU-14 Evitar inscripciones traslapadas (S).
- [ ] **6.3** HU-18 Reporte general para admin (S).
- [ ] **6.4** HU-19 Exportación a PDF (C).
- [ ] **6.5** HU-20 Bitácora de acciones (C).
- [ ] **6.6** HU-06 Recuperar contraseña (C, junto con notificaciones por correo de v2).

---

## Decisiones pendientes

| Tema | Estado | Se decide en |
|---|---|---|
| ORM | Decidido: Drizzle (ADR 0001) | 0.3 |
| Autenticación | Decidido: JWT (ADR 0002) | 0.3 |
| Gestor de paquetes y estructura | Decidido: npm y dos carpetas (`/backend`, `/frontend`) | 0.4 |
| Idioma del README | Decidido: español | 5.6 |

## Bitácora de avance

| Fecha | Fase | Avance | Notas |
|---|---|---|---|
| 2026-12-14 | Planificación | Requisitos, historias, modelo de datos, AGENTS.md y plan listos. | |
| 2026-12-26 | Documentación | Decisiones cerradas: autenticación con JWT (ADR 0002), npm y dos carpetas, README en español. | |
| 2026-12-26 | Fase 0 | 0.5 Esquema Drizzle con migración 0000; 0.6 seed idempotente (T-03). | PR #3, #4. Migración verificada contra PostgreSQL real. |
| 2026-12-30 | Fase 0 | 0.7 CI en GitHub Actions (T-02); 0.8 prueba de `CHECK` e índice parcial. | PR #6, #7. Job simulado en local; las primeras ejecuciones en GitHub quedaron en cola/canceladas por GitHub, pendiente confirmar verde. |
| 2026-12-30 | Fase 0 | 0.1 README inicial en español, licencia MIT y protección de `main` (PR obligatorio + checks de CI, sin force push ni borrado). | Protección aplicada por API; requiere los checks "Backend" y "Frontend" en verde. |
| 2026-12-31 | Fase 1 | 1.1 Registro de estudiante con argon2 y JWT (HU-01); 1.2 login, logout y límite de peticiones en `/auth` (HU-02). | PR #10, #12; arreglo de CI por paralelismo en PR #11. 0.2 omitida (no se generó el archivo de constitución). |
| 2026-12-31 | Fase 1 | 1.3 Middleware `authenticate` (JWT + `is_active` en BD) y `requireRole` con matriz rol × endpoint, más `GET /auth/me`. | Pruebas de 401/403/200 por rol; la matriz rol × recurso se documenta en 1.6. |
| 2026-12-31 | Fase 1 | 1.4 Admin crea coordinadores y activa/desactiva cuentas (`/admin/coordinators`, `/admin/users/:id/active`), 403 para no-admin. | 10 pruebas de integración; la cuenta desactivada no puede iniciar sesión ni usar su token. |
| 2026-12-31 | Fase 1 | 1.6 `docs/roles-y-permisos.md` con la matriz rol × recurso (endpoints hechos y planificados), reglas de `authenticate`/`requireRole` y RN-09. | Enlazado desde el README. |
| 2026-12-31 | Fase 1 | 1.5 Pantallas de registro e inicio de sesión, sesión persistida con `/auth/me`, rutas protegidas y panel por rol (React Router). | 9 pruebas con Testing Library; formularios con autocomplete/semántica y errores accesibles (guía Modern Web Guidance). |
