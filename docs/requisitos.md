# Requisitos de VisitaTec

> Versión 0.1 (borrador). Documento vivo: cada cambio de alcance se registra en el historial de commits y, si es una decisión de arquitectura, en `docs/adr/`.

## 1. Propósito y alcance

**VisitaTec** es una plataforma web para gestionar visitas técnicas a empresas: publicar visitas, inscribir estudiantes con control de cupos, registrar asistencia y generar reportes.

**Problema que resuelve:** la coordinación de visitas técnicas (cupos, listas, asistencia, comunicación) suele hacerse con formularios y hojas de cálculo separadas, lo que genera errores, sobrecupo y reportes manuales.

**Dentro del alcance (MVP):** autenticación, gestión de empresas y visitas, inscripción con cupos y lista de espera, asistencia, reportes exportables.

**Fuera del alcance (v2):** notificaciones por correo, constancias en PDF con código QR, dashboard con gráficas, calendario, aplicación móvil nativa, pagos.

## 2. Roles

| Rol | Descripción | Cómo se obtiene |
|---|---|---|
| **Estudiante** | Consulta visitas, se inscribe y cancela. | Registro público. |
| **Coordinador** | Gestiona empresas y visitas, controla asistencia. | Lo asigna un Admin. |
| **Admin** | Gestiona usuarios y ve reportes generales. | Creado por seed inicial. |

## 3. Glosario

- **Visita:** evento en una empresa, con fecha, cupo y requisitos.
- **Cupo:** número máximo de inscripciones confirmadas de una visita.
- **Inscripción:** relación estudiante–visita con un estado (ver sección 5).
- **Lista de espera:** inscripciones en cola cuando no hay cupo, ordenadas por fecha de solicitud.

## 4. Requisitos funcionales

**Prioridad (MoSCoW):** M = imprescindible para el MVP, S = deseable, C = si hay tiempo.

### 4.1 Autenticación y usuarios

| ID | Requisito | Rol | Prior. |
|---|---|---|---|
| RF-01 | El sistema permite registrar una cuenta de estudiante con nombre, correo, carnet y contraseña. | Estudiante | M |
| RF-02 | El sistema permite iniciar y cerrar sesión. | Todos | M |
| RF-03 | El sistema restringe cada funcionalidad según el rol del usuario. | Todos | M |
| RF-04 | El admin puede crear coordinadores y activar o desactivar cuentas. | Admin | M |
| RF-05 | El usuario puede editar su perfil y cambiar su contraseña. | Todos | S |
| RF-06 | El usuario puede recuperar su contraseña. | Todos | C |

### 4.2 Empresas y visitas

| ID | Requisito | Rol | Prior. |
|---|---|---|---|
| RF-07 | El coordinador puede crear, editar y desactivar empresas (nombre, sector, dirección, contacto). | Coordinador | M |
| RF-08 | El coordinador puede crear una visita: empresa, título, descripción, fecha y hora, cupo, requisitos y fecha límite de inscripción. | Coordinador | M |
| RF-09 | El coordinador puede editar, publicar, cerrar o cancelar una visita (estados en sección 5). | Coordinador | M |
| RF-10 | Al reducir el cupo de una visita, el sistema impide dejarlo por debajo de las inscripciones confirmadas. | Coordinador | M |
| RF-11 | El estudiante puede listar visitas publicadas, filtrarlas (fecha, empresa, sector) y ver su detalle con cupos disponibles. | Estudiante | M |

### 4.3 Inscripciones

| ID | Requisito | Rol | Prior. |
|---|---|---|---|
| RF-12 | El estudiante puede inscribirse a una visita publicada y abierta. Si hay cupo, queda **confirmada**; si no, queda **en espera**. | Estudiante | M |
| RF-13 | El sistema impide más de una inscripción activa del mismo estudiante en la misma visita. | Sistema | M |
| RF-14 | El estudiante puede cancelar su inscripción hasta el límite definido en RN-05. | Estudiante | M |
| RF-15 | Al liberarse un cupo, el sistema promueve automáticamente a la primera inscripción en espera (orden de llegada). | Sistema | M |
| RF-16 | El estudiante puede ver el listado de sus inscripciones y su estado. | Estudiante | M |
| RF-17 | El sistema impide inscribirse a dos visitas con fechas y horas que se traslapan. | Sistema | S |

### 4.4 Asistencia y reportes

| ID | Requisito | Rol | Prior. |
|---|---|---|---|
| RF-18 | El coordinador puede ver los inscritos de las visitas que él creó (confirmados y en espera). | Coordinador | M |
| RF-19 | El coordinador puede marcar asistencia (asistió / no asistió) de los confirmados, solo desde la fecha de la visita. | Coordinador | M |
| RF-20 | El coordinador puede exportar el reporte de una visita en CSV (inscritos, asistencia, porcentaje). | Coordinador | M |
| RF-21 | El admin puede ver un reporte general: visitas realizadas, inscritos totales y asistencia promedio. | Admin | S |
| RF-22 | El reporte de visita puede exportarse también en PDF. | Coordinador | C |
| RF-23 | El sistema registra una bitácora de acciones sensibles (creación, cancelación y cambios de estado de visitas, cambios de rol). | Sistema | C |

## 5. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | El número de inscripciones **confirmadas** de una visita nunca supera su cupo. |
| RN-02 | Solo las visitas en estado **publicada** aceptan nuevas inscripciones. |
| RN-03 | No se aceptan inscripciones después de la fecha límite de inscripción ni de la fecha de la visita. |
| RN-04 | La lista de espera se atiende estrictamente por fecha y hora de solicitud. |
| RN-05 | La cancelación por parte del estudiante se permite hasta **24 horas antes** de la visita (valor configurable). |
| RN-06 | Una visita cancelada cancela todas sus inscripciones activas. |
| RN-07 | Solo se puede marcar asistencia a inscripciones confirmadas. |
| RN-08 | Un estudiante con 2 o más inasistencias seguidas puede ser marcado por el coordinador (regla opcional, se evaluará en v2). |
| RN-09 | Un coordinador solo puede ver y gestionar las visitas que **él creó** (y sus inscritos, asistencia y reportes). El admin puede ver todas. |

**Estados de una visita:** `borrador → publicada → cerrada → finalizada`, o `cancelada` desde `borrador`, `publicada` o `cerrada`.

**Estados de una inscripción:**

```mermaid
stateDiagram-v2
    [*] --> confirmada: hay cupo
    [*] --> en_espera: sin cupo
    en_espera --> confirmada: se libera un cupo
    confirmada --> cancelada: cancela el estudiante
    en_espera --> cancelada: cancela el estudiante
    confirmada --> asistio: coordinador marca asistencia
    confirmada --> no_asistio: coordinador marca inasistencia
```

## 6. Requisitos no funcionales

Cada requisito es **medible** para poder verificarlo.

### Rendimiento y concurrencia

| ID | Requisito | Cómo se verifica |
|---|---|---|
| RNF-01 | El 95 % de las lecturas de la API responde en menos de 500 ms (con el servicio ya activo). | Prueba de carga ligera (k6 o autocannon). |
| RNF-02 | Ante 50 inscripciones simultáneas al último cupo, exactamente una queda confirmada y las demás en espera, sin sobrecupo. | Prueba de integración automatizada con transacciones. |
| RNF-03 | La primera petición tras inactividad (arranque en frío del plan gratuito) puede tardar hasta 60 s. El frontend muestra un indicador de carga explícito. | Prueba manual documentada. |

### Seguridad

| ID | Requisito |
|---|---|
| RNF-04 | Las contraseñas se almacenan con hash seguro (argon2 o bcrypt), nunca en texto plano. |
| RNF-05 | Toda autorización se valida en el **backend**, no solo ocultando botones en el frontend. |
| RNF-06 | Toda entrada de la API se valida con esquemas (Zod) y las consultas usan parámetros, nunca concatenación de SQL. |
| RNF-07 | Se aplica límite de peticiones en autenticación y CORS restringido al dominio del frontend. |
| RNF-08 | Los secretos solo existen en variables de entorno; el repositorio incluye `.env.example` sin valores reales. |
| RNF-09 | El sistema cumple las mitigaciones básicas de OWASP Top 10 relevantes (control de acceso, inyección, autenticación). |

### Calidad y mantenibilidad

| ID | Requisito | Cómo se verifica |
|---|---|---|
| RNF-10 | Cobertura de pruebas de al menos 70 % en la lógica de negocio (servicios). | Reporte de cobertura en CI. |
| RNF-11 | Ningún cambio llega a `main` sin lint, verificación de tipos y pruebas en verde. | GitHub Actions + protección de rama. |
| RNF-12 | Los cambios de base de datos se aplican solo mediante migraciones versionadas. | Revisión de PR. |
| RNF-13 | El proyecto se levanta en local con un solo comando (`docker compose up`). | Prueba en máquina limpia. |
| RNF-14 | La API está documentada con OpenAPI y publicada en `/docs`. | Revisión manual. |

### Usabilidad y accesibilidad

| ID | Requisito |
|---|---|
| RNF-15 | La interfaz es responsiva y usable desde 360 px de ancho. |
| RNF-16 | Contraste de color y navegación por teclado conforme a WCAG 2.1 nivel AA en las pantallas principales. |
| RNF-17 | Interfaz en español; mensajes de error claros y accionables. |

### Datos y privacidad

| ID | Requisito |
|---|---|
| RNF-18 | Se almacenan únicamente los datos personales necesarios (nombre, correo, carnet). |
| RNF-19 | El repositorio y el entorno de demostración usan **solo datos ficticios**. |

## 7. Restricciones y supuestos

- **Costo cero:** todo el despliegue usa planes gratuitos; el diseño debe tolerar sus límites (suspensión por inactividad, almacenamiento reducido).
- **Un solo desarrollador, 4 a 6 semanas** para el MVP.
- **Stack definido:** React, Node/Express, PostgreSQL, TypeScript.
- **Supuesto:** el volumen esperado es pequeño (cientos de usuarios, decenas de visitas); no se diseña para escala masiva.
- **Supuesto:** una visita pertenece a una sola empresa.

## 8. Criterios de aceptación de los requisitos críticos

**RF-12 / RN-01 (inscripción con cupo)**
- Dado que una visita publicada tiene cupo disponible, cuando un estudiante se inscribe, entonces su inscripción queda *confirmada* y los cupos disponibles bajan en 1.
- Dado que una visita publicada no tiene cupo, cuando un estudiante se inscribe, entonces su inscripción queda *en espera* con su posición en la cola.
- Dado que un estudiante ya tiene una inscripción activa en esa visita, cuando intenta inscribirse de nuevo, entonces el sistema responde con error y no crea otra inscripción.

**RF-15 (promoción de lista de espera)**
- Dado que hay inscripciones en espera, cuando un estudiante confirmado cancela, entonces la inscripción en espera más antigua pasa a *confirmada* en la misma operación.

**RF-19 (asistencia)**
- Dado que la fecha de la visita aún no llega, cuando el coordinador intenta marcar asistencia, entonces el sistema lo rechaza.

## 9. Trazabilidad

Cada requisito `M` debe mapearse a: una historia de usuario (`docs/historias-de-usuario.md`), una o más pruebas automatizadas y una tarea en `docs/PLAN.md`. Los IDs (`RF-xx`, `RN-xx`, `RNF-xx`) se citan en los mensajes de commit y en los PR.
