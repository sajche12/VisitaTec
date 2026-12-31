# Roles y permisos

> Matriz **rol × recurso** que exige HU-03 (RF-03, RNF-05). Documento vivo: se actualiza en el mismo PR que añade o cambia un endpoint.

## 1. Cómo se aplica

1. **`authenticate`** (`backend/src/middleware/authenticate.ts`): exige `Authorization: Bearer <token>`, verifica firma HS256 y expiración (ADR 0002) y **carga `role` e `is_active` desde la base de datos**. Sin token, token inválido o cuenta desactivada → `401`. El rol que diga el token no se usa para autorizar.
2. **`requireRole(...roles)`** (`backend/src/middleware/authorize.ts`): lista **explícita** de roles permitidos. Si el rol del usuario no está en la lista → `403`.
3. **Propiedad (RN-09):** un coordinador solo accede a las visitas con `created_by = su id` (y sus inscritos, asistencia y reportes). Se aplica en un solo lugar reutilizable; una visita ajena responde `404`.
4. **Admin no hereda permisos de coordinador.** Cada endpoint indica exactamente qué roles lo usan. Cuando el admin necesita ver algo (por ejemplo, todas las visitas según RN-09), se añade `'admin'` explícitamente en `requireRole` o en la lógica del servicio.
5. La autorización es **siempre en el backend** (RNF-05): ocultar botones en la interfaz no cuenta como control.

Códigos: `401` sin autenticar o cuenta desactivada · `403` autenticado con rol no permitido · `404` recurso inexistente o de otro coordinador (RN-09).

## 2. Leyenda

- ✅ Permitido.
- ❌ `403 Forbidden`.
- 🔒 Solo sobre recursos propios (el id del dueño se compara con el usuario autenticado; ajeno → `404`/`403`).
- 🌐 Público (sin token).
- `—` No aplica.
- **Estado:** `hecho` = endpoint implementado y con prueba de rol; `pendiente` = llega con la tarea indicada del plan.

## 3. Autenticación y usuarios (hecho ✅)

| Recurso / endpoint | Estudiante | Coordinador | Admin | Anónimo | Estado |
|---|---|---|---|---|---|
| `POST /auth/register` | — | — | — | 🌐 | Hecho (HU-01) |
| `POST /auth/login` | — | — | — | 🌐 | Hecho (HU-02) |
| `POST /auth/logout` | — | — | — | 🌐 | Hecho (HU-02) |
| `GET /auth/me` | ✅ su perfil | ✅ su perfil | ✅ su perfil | ❌ 401 | Hecho (HU-03) |
| `POST /admin/coordinators` | ❌ | ❌ | ✅ | ❌ 401 | Hecho (HU-04) |
| `PATCH /admin/users/:id/active` | ❌ | ❌ | ✅ | ❌ 401 | Hecho (HU-04) |
| `GET /health` | — | — | — | 🌐 | Hecho (T-01) |

Pruebas: `backend/src/routes/auth.test.ts` (registro, login, logout), `backend/src/middleware/auth-middleware.test.ts` (401 sin token/inválido/expirado/desactivado y matriz rol × endpoint con 403/200) y `backend/src/routes/admin.test.ts` (403 para estudiante y coordinador, 404, cuenta desactivada fuera).

## 4. Recursos planificados de la app

> Endpoints y respuestas **se fijan al implementar cada historia**; esta tabla es la intención acordada con `docs/requisitos.md`. Se actualiza en el PR de cada tarea.

### Empresas (RF-07 → tarea 2.1)

| Acción | Estudiante | Coordinador | Admin | Requisito |
|---|---|---|---|---|
| Listar empresas activas | ✅ solo lectura al armar/filtrar visitas | ✅ | ✅ | RF-07, RF-11 |
| Crear / editar / desactivar empresa | ❌ | ✅ (catálogo compartido) | ❌ | RF-07, D-04 |

### Visitas (RF-08, RF-09, RF-10, RF-11 → tareas 2.2–2.6)

| Acción | Estudiante | Coordinador | Admin | Requisito |
|---|---|---|---|---|
| Listar visitas publicadas y ver detalle con cupos | ✅ | ✅ | ✅ | RF-11 |
| Crear visita en borrador | ❌ | ✅ | ❌ | RF-08 |
| Editar / publicar / cerrar / cancelar visita | ❌ | 🔒 solo las propias (ajena → 404) | ❌ | RF-09, RF-10, RN-06, RN-09 |
| Ver todas las visitas (propiedad ajena) | ❌ | ❌ | ✅ | RN-09 |

### Inscripciones (RF-12 a RF-17 → tareas 3.1–3.6, 6.2)

| Acción | Estudiante | Coordinador | Admin | Requisito |
|---|---|---|---|---|
| Inscribirse a visita publicada (cupo o espera) | ✅ | ❌ | ❌ | RF-12, RN-01 a RN-03 |
| Cancelar inscripción propia (dentro del plazo) | 🔒 ✅ | ❌ | ❌ | RF-14, RN-05 |
| Ver "Mis inscripciones" y posición en espera | 🔒 ✅ | ❌ | ❌ | RF-16 |

### Operación de la visita (RF-18, RF-19, RF-20 → tareas 4.1–4.3)

| Acción | Estudiante | Coordinador | Admin | Requisito |
|---|---|---|---|---|
| Ver inscritos (confirmados y en espera) | ❌ | 🔒 solo visitas propias | ✅ todas | RF-18, RN-09 |
| Marcar asistencia (asistió / no asistió) | ❌ | 🔒 solo visitas propias, desde la fecha | ❌ | RF-19, RN-07 |
| Exportar CSV / PDF de la visita | ❌ | 🔒 solo visitas propias | ❌ | RF-20, RF-22 |

### Reportes y perfil

| Acción | Estudiante | Coordinador | Admin | Requisito |
|---|---|---|---|---|
| Reporte general (visitas realizadas, inscritos, asistencia) | ❌ | ❌ | ✅ | RF-21 (tarea 6.3) |
| Editar perfil y cambiar contraseña propios | 🔒 ✅ | 🔒 ✅ | 🔒 ✅ | RF-05 (tarea 6.1) |
| Cambiar el rol de una cuenta | ❌ | ❌ | ❌ (solo por seed/flujo admin) | — |
| Consultar bitácora de acciones | ❌ | ❌ | ✅ | RF-23 (tarea 6.5) |

## 5. Pruebas de la matriz

- Por cada fila **hecha** hay al menos una prueba automatizada que verifica el resultado esperado (401/403/200) con usuario real del rol correspondiente (`backend/src/middleware/auth-middleware.test.ts`, `backend/src/routes/admin.test.ts`).
- Al implementar cada endpoint nuevo, se añaden las filas de su rol a la prueba del router correspondiente y se actualiza esta tabla en el mismo PR.
