# Base de datos de VisitaTec

> Versión 0.1. Motor: PostgreSQL. El esquema fuente está en [`schema.dbml`](../schema.dbml) (pégalo en [dbdiagram.io](https://dbdiagram.io/d) para ver el diagrama interactivo). Este documento explica **por qué** está diseñado así.

## 1. Convenciones

- **Nombres en inglés** (tablas y columnas, `snake_case`), documentación en español, igual que el código. Por eso el carnet se llama `university_id`.
- **Llaves primarias `uuid`** generadas por la base de datos (`gen_random_uuid()`), excepto `audit_log`, que usa `bigint` autoincremental por ser una bitácora de solo inserción.
- **Fechas con zona horaria** (`timestamptz`), guardadas en UTC. La conversión a hora de Guatemala se hace solo en la interfaz.
- **Borrado:** no se borran filas de negocio; se desactivan (`is_active`) o cambian de estado. Así el historial y los reportes siempre son consistentes.
- **Auditoría básica:** `created_at` y `updated_at` en las tablas principales.

## 2. Diagrama

El diagrama detallado (con todas las columnas) se genera desde `schema.dbml`. Este es el resumen de relaciones, que GitHub renderiza directamente:

```mermaid
erDiagram
    USERS ||--o{ COMPANIES : "registra"
    USERS ||--o{ VISITS : "crea (coordinador)"
    COMPANIES ||--o{ VISITS : "recibe"
    VISITS ||--o{ ENROLLMENTS : "tiene"
    USERS ||--o{ ENROLLMENTS : "se inscribe (estudiante)"
    USERS ||--o{ ENROLLMENTS : "marca asistencia"
    USERS ||--o{ AUDIT_LOG : "realiza"
```

> Cuando lo tengas en dbdiagram, exporta el diagrama como PNG y guárdalo en `docs/img/er-diagram.png` para mostrarlo en el README.

## 3. Diccionario de datos

### 3.1 `users`

Todas las personas que usan el sistema, diferenciadas por `role`.

| Columna | Tipo | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | uuid | No | PK | Identificador. |
| `full_name` | varchar(150) | No | | Nombre completo. |
| `email` | varchar(255) | No | UNIQUE | Correo, normalizado a minúsculas antes de guardar. |
| `university_id` | varchar(20) | Sí | UNIQUE | Carnet universitario. Obligatorio para estudiantes. |
| `password_hash` | varchar(255) | No | | Hash de la contraseña. Nunca se devuelve en la API. |
| `role` | `user_role` | No | Default `student` | `student`, `coordinator` o `admin`. |
| `is_active` | boolean | No | Default `true` | Cuenta habilitada. Si es `false`, no puede iniciar sesión (HU-04). |
| `created_at` / `updated_at` | timestamptz | No | Default `now()` | Marcas de tiempo. |

**CHECK:** `role <> 'student' OR university_id IS NOT NULL`.

### 3.2 `companies`

Catálogo de empresas a visitar. Es **compartido** entre coordinadores: una empresa puede recibir visitas de varios.

| Columna | Tipo | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | uuid | No | PK | Identificador. |
| `name` | varchar(150) | No | UNIQUE | Nombre de la empresa. |
| `sector` | varchar(100) | No | | Sector (tecnología, industrial, etc.). Se usa para filtrar (RF-11). |
| `address` | varchar(255) | Sí | | Dirección. |
| `contact_name` / `contact_email` / `contact_phone` | varchar | Sí | | Datos de contacto. |
| `is_active` | boolean | No | Default `true` | `false` = no aparece al crear visitas nuevas (HU-07). |
| `created_by` | uuid | No | FK → `users.id` | Quién la registró. |
| `created_at` / `updated_at` | timestamptz | No | Default `now()` | |

### 3.3 `visits`

Cada visita técnica. Pertenece a una empresa y a un coordinador.

| Columna | Tipo | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | uuid | No | PK | Identificador. |
| `company_id` | uuid | No | FK → `companies.id` | Empresa visitada. |
| `created_by` | uuid | No | FK → `users.id` | Coordinador propietario. Base de la regla RN-09. |
| `title` | varchar(150) | No | | Título. |
| `description` | text | Sí | | Descripción. |
| `requirements` | text | Sí | | Requisitos para asistir (vestimenta, documentos, etc.). |
| `starts_at` | timestamptz | No | | Inicio. |
| `ends_at` | timestamptz | No | CHECK `> starts_at` | Fin. Necesario para detectar traslapes (RF-17). |
| `registration_deadline` | timestamptz | No | CHECK `<= starts_at` | Fecha límite de inscripción (RN-03). |
| `capacity` | integer | No | CHECK `> 0` | Cupo máximo de inscripciones confirmadas. |
| `cancellation_hours_limit` | integer | No | Default 24, CHECK `>= 0` | Horas antes de la visita hasta las que el estudiante puede cancelar (RN-05). |
| `status` | `visit_status` | No | Default `draft` | Ver sección 5. |
| `created_at` / `updated_at` | timestamptz | No | Default `now()` | |

### 3.4 `enrollments`

Relación estudiante–visita, con su estado y su asistencia.

| Columna | Tipo | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | uuid | No | PK | Identificador. |
| `visit_id` | uuid | No | FK → `visits.id` | Visita. |
| `student_id` | uuid | No | FK → `users.id` | Estudiante inscrito. |
| `status` | `enrollment_status` | No | | Ver sección 5. |
| `requested_at` | timestamptz | No | Default `now()` | Momento de la solicitud. Define el orden de la lista de espera (RN-04). |
| `confirmed_at` | timestamptz | Sí | | Cuándo pasó a confirmada (directo o por promoción desde la espera). |
| `cancelled_at` | timestamptz | Sí | | Cuándo se canceló. |
| `attendance_marked_by` | uuid | Sí | FK → `users.id` | Coordinador que marcó asistencia. |
| `attendance_marked_at` | timestamptz | Sí | | Cuándo se marcó. |
| `created_at` / `updated_at` | timestamptz | No | Default `now()` | |

**UNIQUE parcial:** una sola inscripción activa por estudiante y visita (ver sección 6).

### 3.5 `audit_log` *(opcional, prioridad C, RF-23)*

| Columna | Tipo | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | bigint | No | PK autoincremental | Identificador. |
| `actor_id` | uuid | Sí | FK → `users.id` | Quién hizo la acción (nulo si fue el sistema). |
| `action` | varchar(60) | No | | Ejemplo: `visit.cancelled`, `user.role_changed`. |
| `entity` | varchar(40) | No | | Tipo de recurso afectado. |
| `entity_id` | uuid | No | | Recurso afectado. |
| `details` | jsonb | Sí | | Datos adicionales (valores anteriores y nuevos). |
| `created_at` | timestamptz | No | Default `now()` | |

## 4. Relaciones

| Relación | Cardinalidad | Significado |
|---|---|---|
| `users` → `companies` | 1 a N | Un usuario registra muchas empresas. |
| `users` → `visits` | 1 a N | Un coordinador crea muchas visitas. |
| `companies` → `visits` | 1 a N | Una empresa recibe muchas visitas. |
| `visits` → `enrollments` | 1 a N | Una visita tiene muchas inscripciones. |
| `users` → `enrollments` | 1 a N | Un estudiante tiene muchas inscripciones (en visitas distintas, o repetidas si canceló antes). |
| `users` → `audit_log` | 1 a N | Un usuario genera muchos registros de bitácora. |

## 5. Estados y transiciones

**`visit_status`:**

| Desde | Hacia permitido |
|---|---|
| `draft` | `published`, `cancelled` |
| `published` | `closed`, `cancelled` |
| `closed` | `published` (reabrir), `finished`, `cancelled` |
| `finished` | (ninguno) |
| `cancelled` | (ninguno) |

**`enrollment_status`:**

| Desde | Hacia permitido |
|---|---|
| (nueva) | `confirmed` o `waitlisted` |
| `waitlisted` | `confirmed` (promoción), `cancelled` |
| `confirmed` | `cancelled`, `attended`, `absent` |
| `attended` / `absent` | `attended` / `absent` (corrección, mientras la visita no esté `finished`) |
| `cancelled` | (ninguno; para volver a inscribirse se crea una fila nueva) |

Las transiciones se validan en la capa de servicio con una tabla de transiciones permitidas, y cada una tiene su prueba.

## 6. Integridad: restricciones e índices

### Restricciones que no caben en DBML

dbdiagram no representa `CHECK` ni índices parciales, así que van en la migración SQL:

```sql
-- Estudiantes siempre con carnet
ALTER TABLE users ADD CONSTRAINT ck_users_student_has_university_id
  CHECK (role <> 'student' OR university_id IS NOT NULL);

-- Coherencia de fechas y cupo en visitas
ALTER TABLE visits ADD CONSTRAINT ck_visits_dates
  CHECK (ends_at > starts_at AND registration_deadline <= starts_at);
ALTER TABLE visits ADD CONSTRAINT ck_visits_capacity CHECK (capacity > 0);
ALTER TABLE visits ADD CONSTRAINT ck_visits_cancel_limit
  CHECK (cancellation_hours_limit >= 0);

-- RF-13: una sola inscripción activa por estudiante y visita
CREATE UNIQUE INDEX uq_enrollments_active_per_student_visit
  ON enrollments (visit_id, student_id)
  WHERE status <> 'cancelled';
```

El índice parcial es la defensa final contra duplicados: aunque falle una validación en el código, la base de datos lo impide.

### Índices

| Índice | Para qué consulta |
|---|---|
| `visits (status, starts_at)` | Listado de visitas publicadas ordenadas por fecha (HU-10). |
| `visits (created_by)` | Filtrar las visitas de un coordinador (RN-09). |
| `visits (company_id)` | Filtros por empresa y validación al desactivar una empresa. |
| `enrollments (visit_id, status, requested_at)` | Contar cupos ocupados, listar inscritos y encontrar al primero de la lista de espera. |
| `enrollments (student_id, status)` | "Mis inscripciones" y detección de traslapes. |
| `audit_log (entity, entity_id)` | Historial de un recurso. |

## 7. Cómo se implementan las reglas de negocio

| Regla | Mecanismo |
|---|---|
| RN-01 (nunca sobrecupo) | Transacción con bloqueo de la fila de la visita (`SELECT ... FOR UPDATE`). Ver abajo. |
| RN-02, RN-03 (estado y fecha límite) | Validación en el servicio dentro de la misma transacción. |
| RN-04 (orden de espera) | Orden por `requested_at`, y por `id` para desempatar. |
| RN-05 (límite de cancelación) | Columna `visits.cancellation_hours_limit`, validada en el servicio. |
| RN-06 (cancelar visita cancela inscripciones) | Una sola transacción que cambia la visita y todas sus inscripciones activas. |
| RN-07 (asistencia solo a confirmadas) | Validación de estado en el servicio. |
| RN-09 (coordinador solo ve las suyas) | Toda consulta de visitas añade `created_by = :usuario` cuando el rol es `coordinator`. Se centraliza en un solo lugar del código. |
| RF-13 (sin duplicados) | Índice único parcial. |
| RF-17 (traslapes) | Consulta de rangos de tiempo en el servicio (sección 9). |

### Estrategia de concurrencia (RNF-02)

Al inscribirse o cancelar, se bloquea la fila de la visita para serializar las operaciones sobre sus cupos:

```sql
BEGIN;
  -- 1. Bloquear la visita: las demás inscripciones a la misma visita esperan aquí
  SELECT capacity, status, registration_deadline
    FROM visits WHERE id = :visit_id FOR UPDATE;

  -- 2. Validar estado y fecha límite (en el servicio)

  -- 3. Contar cupos ocupados
  SELECT count(*) FROM enrollments
   WHERE visit_id = :visit_id
     AND status IN ('confirmed', 'attended', 'absent');

  -- 4. Si ocupados < capacity => insertar 'confirmed'; si no => 'waitlisted'
  INSERT INTO enrollments (visit_id, student_id, status, ...) VALUES (...);
COMMIT;
```

Al cancelar una inscripción confirmada, en la misma transacción y con el mismo bloqueo se busca a la primera en espera (`ORDER BY requested_at, id LIMIT 1`) y se promueve.

**Por qué este enfoque:** es simple, correcto y suficiente para el volumen esperado. Los bloqueos solo afectan a inscripciones de la *misma* visita. Se documentará en un ADR junto con las alternativas descartadas.

## 8. Decisiones de diseño (candidatas a ADR)

| ID | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| D-01 | La asistencia se guarda en `enrollments` (estados `attended` / `absent`). | Tabla `attendances` separada. | Es 1 a 1 con la inscripción; una tabla aparte añadiría un JOIN sin beneficio. |
| D-02 | Se añade `ends_at` a las visitas. | Solo `starts_at` y una duración implícita. | Hace posible detectar traslapes (RF-17) con precisión. |
| D-03 | `cancellation_hours_limit` por visita. | Constante global o tabla de configuración. | Cumple "configurable" (RN-05) sin tabla extra y da flexibilidad por visita. |
| D-04 | Empresas compartidas entre coordinadores. | Empresas propias de cada coordinador. | Evita duplicados; el control de propiedad se aplica a las visitas, no al catálogo. |
| D-05 | Reinscripción tras cancelar = fila nueva. | Reactivar la fila cancelada. | Conserva el historial completo y el orden real de la lista de espera. |
| D-06 | Bloqueo pesimista de la fila de la visita. | Bloqueo optimista con reintentos, o contador desnormalizado. | Más simple de razonar y probar. |
| D-07 | La posición en la lista de espera se **calcula**, no se almacena. | Columna `position` actualizada en cada cambio. | Evita inconsistencias al reordenar tras cancelaciones. |
| D-08 | No hay tabla de sesiones por ahora. | Tabla `sessions` con refresh tokens. | Depende de la decisión de autenticación (ADR 0002). Si se usan refresh tokens con rotación, se añade. |

## 9. Consultas clave

**Cupos ocupados y disponibles de una visita**

```sql
SELECT v.capacity,
       count(e.*) FILTER (WHERE e.status IN ('confirmed','attended','absent')) AS taken,
       v.capacity - count(e.*) FILTER (WHERE e.status IN ('confirmed','attended','absent')) AS available
  FROM visits v
  LEFT JOIN enrollments e ON e.visit_id = v.id
 WHERE v.id = :visit_id
 GROUP BY v.id;
```

**Posición de un estudiante en la lista de espera**

```sql
SELECT position FROM (
  SELECT id, row_number() OVER (ORDER BY requested_at, id) AS position
    FROM enrollments
   WHERE visit_id = :visit_id AND status = 'waitlisted'
) q
WHERE id = :enrollment_id;
```

**¿Se traslapa con otra inscripción activa? (RF-17)**

```sql
SELECT 1
  FROM enrollments e
  JOIN visits v ON v.id = e.visit_id
 WHERE e.student_id = :student_id
   AND e.status IN ('confirmed', 'waitlisted')
   AND tstzrange(v.starts_at, v.ends_at) && tstzrange(:new_start, :new_end)
 LIMIT 1;
```

*Se consideran activas tanto las confirmadas como las de lista de espera para no comprometer al estudiante a dos horarios simultáneos.*

## 10. Nota para elegir el ORM

El diseño depende de dos recursos de PostgreSQL: **`CHECK`** y **el índice único parcial**. Según lo que conozco, Prisma no los declara en su esquema y obliga a escribirlos como SQL manual dentro de la migración, mientras que Drizzle sí los soporta de forma nativa. Verifica el estado actual de la versión que uses antes de decidir. Si eliges Prisma, esas restricciones deben quedar siempre en migraciones SQL revisadas.

## 11. Usar el esquema en dbdiagram

1. Entra a [dbdiagram.io/d](https://dbdiagram.io/d) y crea un diagrama nuevo.
2. Pega el contenido completo de `schema.dbml` en el editor de la izquierda.
3. Acomoda las tablas arrastrándolas: `users` al centro, `visits` y `enrollments` a los lados.
4. Exporta como PNG o PDF y guárdalo en `docs/img/`.
5. Cuando el esquema cambie, actualiza **primero** el `.dbml` y la migración, y después este documento.
