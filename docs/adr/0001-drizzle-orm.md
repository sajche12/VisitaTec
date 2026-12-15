# ADR 0001: Drizzle ORM como capa de acceso a datos

- **Estado:** Aceptada
- **Fecha:** 2026-12-14

## Contexto

VisitaTec depende de la integridad de los datos en PostgreSQL. Tres reglas del dominio se refuerzan en la propia base de datos, además de validarse en el código:

- Restricciones `CHECK` (cupo positivo, coherencia de fechas, estudiante con carnet).
- Un **índice único parcial** que impide más de una inscripción activa por estudiante y visita (`WHERE status <> 'cancelled'`).
- Transacciones con bloqueo de fila (`SELECT ... FOR UPDATE`) para controlar los cupos sin sobrecupo.

Se necesita un ORM o capa de acceso a datos que permita declarar estas restricciones en el esquema, generar migraciones versionadas y mantener tipado fuerte en TypeScript.

## Decisión

Usar **Drizzle ORM** con **drizzle-kit** para migraciones.

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| **Prisma** | Según lo investigado, no declara `CHECK` ni índices parciales en su esquema; habría que escribirlos como SQL manual en cada migración, separando el modelo real del esquema declarado. |
| **SQL directo con `pg`** | Máximo control, pero sin tipado derivado del esquema y con más código repetitivo para consultas y migraciones. |
| **Query builder (Kysely)** | Buena opción de tipado, pero no genera migraciones desde el esquema; habría que sumar otra herramienta. |

## Consecuencias

**Positivas**
- El esquema completo, incluidas restricciones e índice parcial, vive en TypeScript y produce migraciones SQL revisables.
- Tipos inferidos desde el esquema, sin generación de código aparte.
- Buen soporte de transacciones y de SQL "crudo" cuando se necesita (por ejemplo, `FOR UPDATE`).

**Negativas y mitigaciones**
- Herramienta más joven que Prisma, con documentación y comunidad más pequeñas. Se fija la versión y se revisan las notas de cada actualización.
- **No usar `drizzle-kit push`:** no detecta cambios en el SQL de las restricciones `CHECK`. Se usa siempre `generate` + `migrate`, y se revisa el SQL generado en cada PR.
- Se añade una prueba de integración que confirma que la base rechaza datos que violen las restricciones (tarea 0.8 del plan).
