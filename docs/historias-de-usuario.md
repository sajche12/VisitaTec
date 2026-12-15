# Historias de usuario de VisitaTec

> Versión 0.1. Cada historia enlaza con los requisitos de [`requisitos.md`](./requisitos.md) mediante sus IDs (`RF-xx`, `RN-xx`, `RNF-xx`).

## Convenciones

- **Formato:** *Como* [rol], *quiero* [acción], *para* [beneficio].
- **Prioridad (MoSCoW):** M = imprescindible, S = deseable, C = si hay tiempo.
- **Tamaño:** S (≈ medio día), M (≈ 1 a 2 días), L (≈ 3 días o más). Si una historia es L, se divide antes de empezar.
- **Criterios de aceptación:** formato *Dado / Cuando / Entonces*. Son la base de las pruebas automatizadas.

**Definición de listo (DoR):** la historia tiene criterios de aceptación claros, está enlazada a requisitos y cabe en un PR razonable.

**Definición de terminado (DoD):** compila, lint y tipos en verde, pruebas de los criterios de aceptación pasando, documentación afectada actualizada (API, README, ER) y PR integrado a `main` con CI en verde.

## Resumen

| ID | Historia | Rol | Requisitos | Prior. | Tam. |
|---|---|---|---|---|---|
| HU-01 | Registrarme como estudiante | Estudiante | RF-01 | M | M |
| HU-02 | Iniciar y cerrar sesión | Todos | RF-02 | M | M |
| HU-03 | Acceso restringido por rol | Todos | RF-03, RNF-05 | M | M |
| HU-04 | Gestionar coordinadores | Admin | RF-04 | M | S |
| HU-05 | Editar mi perfil y contraseña | Todos | RF-05 | S | S |
| HU-06 | Recuperar mi contraseña | Todos | RF-06 | C | M |
| HU-07 | Gestionar empresas | Coordinador | RF-07 | M | M |
| HU-08 | Crear una visita | Coordinador | RF-08 | M | M |
| HU-09 | Editar y cambiar estado de una visita | Coordinador | RF-09, RF-10, RN-06 | M | L |
| HU-10 | Explorar visitas disponibles | Estudiante | RF-11 | M | M |
| HU-11 | Inscribirme a una visita | Estudiante | RF-12, RF-13, RN-01 a RN-03, RNF-02 | M | L |
| HU-12 | Cancelar mi inscripción | Estudiante | RF-14, RF-15, RN-04, RN-05 | M | L |
| HU-13 | Ver mis inscripciones | Estudiante | RF-16 | M | S |
| HU-14 | Evitar inscripciones traslapadas | Estudiante | RF-17 | S | M |
| HU-15 | Ver los inscritos de una visita | Coordinador | RF-18, RN-09 | M | S |
| HU-16 | Marcar asistencia | Coordinador | RF-19, RN-07 | M | M |
| HU-17 | Exportar reporte CSV | Coordinador | RF-20 | M | S |
| HU-18 | Ver reporte general | Admin | RF-21 | S | M |
| HU-19 | Exportar reporte en PDF | Coordinador | RF-22 | C | M |
| HU-20 | Consultar bitácora de acciones | Admin | RF-23 | C | M |

**Historias técnicas** (habilitadores, sin valor directo para un usuario pero necesarios): T-01 a T-05, al final del documento.

---

## Épica A: Autenticación y usuarios

### HU-01: Registrarme como estudiante
**Como** estudiante, **quiero** crear una cuenta con mi nombre, correo, carnet y contraseña, **para** poder inscribirme a visitas.

- Dado que ingreso datos válidos, cuando envío el formulario, entonces se crea mi cuenta con rol *estudiante* y quedo autenticado.
- Dado que el correo o el carnet ya existen, cuando intento registrarme, entonces veo un error claro y no se crea la cuenta.
- Dado que la contraseña no cumple el mínimo definido (8 caracteres), cuando envío, entonces se rechaza con un mensaje que indica el motivo.
- La contraseña se guarda con hash (RNF-04) y nunca se devuelve en ninguna respuesta de la API.

### HU-02: Iniciar y cerrar sesión
**Como** usuario registrado, **quiero** iniciar y cerrar sesión, **para** acceder de forma segura a mis funciones.

- Dado que mis credenciales son correctas, cuando inicio sesión, entonces accedo a la pantalla de inicio correspondiente a mi rol.
- Dado que mis credenciales son incorrectas, cuando intento iniciar sesión, entonces veo un mensaje genérico que no revela si falló el correo o la contraseña.
- Dado que cierro sesión, cuando intento acceder a una ruta protegida, entonces soy redirigido al inicio de sesión.
- Dado que hago varios intentos fallidos seguidos, entonces el sistema aplica límite de peticiones (RNF-07).

### HU-03: Acceso restringido por rol
**Como** administrador del sistema, **quiero** que cada rol solo acceda a lo que le corresponde, **para** proteger la información y las operaciones.

- Dado que soy estudiante, cuando intento llamar un endpoint de coordinador, entonces recibo *403 Prohibido*.
- Dado que no estoy autenticado, cuando llamo un endpoint protegido, entonces recibo *401 No autorizado*.
- La validación se hace en el backend; ocultar botones en la interfaz no cuenta como control (RNF-05).
- Existe una prueba automatizada por cada combinación rol–endpoint crítica (matriz en `docs/roles-y-permisos.md`).

### HU-04: Gestionar coordinadores
**Como** admin, **quiero** crear coordinadores y activar o desactivar cuentas, **para** controlar quién gestiona las visitas.

- Dado que soy admin, cuando creo un coordinador con datos válidos, entonces se crea con rol *coordinador*.
- Dado que desactivo una cuenta, cuando esa persona intenta iniciar sesión, entonces el acceso es rechazado.
- Dado que no soy admin, cuando intento acceder a esta función, entonces recibo *403*.

### HU-05: Editar mi perfil y contraseña *(S)*
**Como** usuario, **quiero** actualizar mis datos y cambiar mi contraseña, **para** mantener mi cuenta al día.

- Dado que ingreso mi contraseña actual correcta y una nueva válida, cuando guardo, entonces la contraseña cambia.
- Dado que la contraseña actual es incorrecta, entonces el cambio se rechaza.
- No puedo cambiar mi propio rol.

### HU-06: Recuperar mi contraseña *(C)*
**Como** usuario, **quiero** restablecer mi contraseña si la olvido, **para** recuperar el acceso.

- Dado que solicito recuperación con un correo, entonces el sistema responde lo mismo exista o no la cuenta (evita enumerar usuarios).
- Dado que uso un enlace de recuperación válido, entonces puedo definir una nueva contraseña; el enlace expira y es de un solo uso.
- *Nota:* requiere envío de correo, así que se evalúa junto con las notificaciones de v2.

---

## Épica B: Empresas y visitas

### HU-07: Gestionar empresas
**Como** coordinador, **quiero** registrar, editar y desactivar empresas, **para** reutilizarlas al crear visitas.

- Dado que ingreso nombre, sector, dirección y contacto, cuando guardo, entonces la empresa queda disponible para crear visitas.
- Dado que desactivo una empresa con visitas futuras publicadas, entonces el sistema me avisa y no permite desactivarla hasta resolverlas.
- Las empresas desactivadas no aparecen al crear visitas nuevas, pero se conservan en el historial.

### HU-08: Crear una visita
**Como** coordinador, **quiero** crear una visita con empresa, fecha, cupo y requisitos, **para** abrir inscripciones.

- Dado que completo los campos obligatorios, cuando guardo, entonces la visita se crea en estado *borrador*.
- Dado que la fecha límite de inscripción es posterior a la fecha de la visita, entonces se rechaza.
- Dado que el cupo es cero o negativo, entonces se rechaza.
- Una visita en *borrador* no es visible para los estudiantes.

### HU-09: Editar y cambiar estado de una visita
**Como** coordinador, **quiero** editar una visita y moverla entre estados, **para** controlar su ciclo de vida.

- Dado que una visita está en *borrador*, cuando la publico, entonces pasa a *publicada* y es visible para estudiantes.
- Dado que intento reducir el cupo por debajo de las inscripciones confirmadas, entonces se rechaza con el número mínimo permitido (RF-10).
- Dado que cancelo una visita, entonces todas sus inscripciones activas pasan a *cancelada* en la misma operación (RN-06).
- Dado que intento una transición de estado inválida (por ejemplo, de *finalizada* a *publicada*), entonces se rechaza.
- Dado que intento editar o cambiar el estado de una visita creada por otro coordinador, entonces recibo *404* (RN-09).
- *Tamaño L:* se divide en dos PR (edición de datos / máquina de estados).

### HU-10: Explorar visitas disponibles
**Como** estudiante, **quiero** ver y filtrar las visitas publicadas con sus cupos, **para** elegir a cuál inscribirme.

- Dado que hay visitas publicadas, cuando abro el listado, entonces veo título, empresa, fecha y cupos disponibles.
- Dado que aplico filtros por fecha, empresa o sector, entonces el listado se actualiza con los resultados correspondientes.
- Dado que una visita está llena, entonces se muestra como *llena (lista de espera disponible)*.
- Las visitas en borrador, canceladas o ya finalizadas no aparecen en el listado principal.

---

## Épica C: Inscripciones

### HU-11: Inscribirme a una visita
**Como** estudiante, **quiero** inscribirme a una visita, **para** asegurar mi lugar o entrar a la lista de espera.

- Dado que hay cupo, cuando me inscribo, entonces mi inscripción queda *confirmada* y los cupos disponibles bajan en 1.
- Dado que no hay cupo, cuando me inscribo, entonces quedo *en espera* y veo mi posición en la cola.
- Dado que ya tengo una inscripción activa en esa visita, entonces el sistema la rechaza (RF-13).
- Dado que la fecha límite de inscripción ya pasó o la visita no está publicada, entonces se rechaza (RN-02, RN-03).
- Dado que 50 estudiantes se inscriben al mismo tiempo al último cupo, entonces exactamente uno queda confirmado (RNF-02).
- *Tamaño L:* incluye la lógica transaccional y la prueba de concurrencia.

### HU-12: Cancelar mi inscripción
**Como** estudiante, **quiero** cancelar mi inscripción, **para** liberar mi lugar si ya no puedo asistir.

- Dado que faltan más de 24 horas para la visita, cuando cancelo, entonces mi inscripción pasa a *cancelada*.
- Dado que faltan menos de 24 horas, entonces la cancelación se rechaza y se explica el motivo (RN-05).
- Dado que cancelo una inscripción confirmada y hay lista de espera, entonces la inscripción en espera más antigua pasa a *confirmada* en la misma operación (RF-15, RN-04).
- Dado que cancelo desde la lista de espera, entonces las posiciones posteriores se reordenan correctamente.

### HU-13: Ver mis inscripciones
**Como** estudiante, **quiero** consultar mis inscripciones y su estado, **para** saber a qué visitas voy a asistir.

- Dado que tengo inscripciones, cuando abro "Mis inscripciones", entonces veo cada una con estado (confirmada, en espera, cancelada, asistió, no asistió).
- Para las inscripciones en espera se muestra la posición actual en la cola.

### HU-14: Evitar inscripciones traslapadas *(S)*
**Como** estudiante, **quiero** que el sistema me impida inscribirme a dos visitas al mismo horario, **para** no comprometerme a algo imposible.

- Dado que ya tengo una inscripción activa que se traslapa con la nueva visita, cuando intento inscribirme, entonces el sistema me lo impide e indica con cuál visita choca.

---

## Épica D: Asistencia y reportes

### HU-15: Ver los inscritos de una visita
**Como** coordinador, **quiero** ver la lista de inscritos confirmados y en espera, **para** preparar la visita.

- Dado que abro una visita, entonces veo los confirmados y los en espera por separado, con nombre y carnet.
- Solo puedo ver y gestionar las visitas que yo creé (RN-09). Si intento abrir una visita de otro coordinador, recibo *404*, para no revelar que existe. El admin puede ver todas.

### HU-16: Marcar asistencia
**Como** coordinador, **quiero** marcar quién asistió, **para** llevar el control real de la visita.

- Dado que llegó la fecha de la visita, cuando marco asistió o no asistió a un confirmado, entonces el estado se guarda.
- Dado que la fecha aún no llega, entonces el sistema rechaza el registro (RF-19).
- Dado que intento marcar asistencia a una inscripción en espera o cancelada, entonces se rechaza (RN-07).
- Puedo corregir una marca de asistencia mientras la visita no esté *finalizada*.

### HU-17: Exportar reporte CSV
**Como** coordinador, **quiero** descargar un CSV con los inscritos y su asistencia, **para** entregar informes a la dirección.

- Dado que abro una visita con inscritos, cuando exporto, entonces descargo un CSV con carnet, nombre, estado de inscripción y asistencia, más el porcentaje de asistencia.
- El archivo abre correctamente en Excel con tildes y la letra ñ (codificación UTF-8 con BOM).

### HU-18: Ver reporte general *(S)*
**Como** admin, **quiero** ver estadísticas globales, **para** evaluar la actividad del programa.

- Dado que existen visitas realizadas, cuando abro el reporte, entonces veo total de visitas, inscritos totales y asistencia promedio, con filtro por rango de fechas.

### HU-19: Exportar reporte en PDF *(C)*
**Como** coordinador, **quiero** exportar el reporte de una visita en PDF, **para** compartirlo con formato presentable.

- Dado que exporto en PDF, entonces el documento contiene los mismos datos que el CSV con encabezado de la visita y fecha de generación.

### HU-20: Consultar bitácora de acciones *(C)*
**Como** admin, **quiero** ver quién hizo qué en acciones sensibles, **para** auditar cambios.

- Dado que se crea, cancela o cambia de estado una visita, o se cambia un rol, entonces se registra usuario, acción, fecha y recurso afectado.
- La bitácora es de solo lectura y no puede editarse desde la aplicación.

---

## Historias técnicas

| ID | Historia | Requisitos | Prior. | Tam. |
|---|---|---|---|---|
| T-01 | Como desarrollador, quiero levantar todo el proyecto en local con `docker compose up`, para trabajar y probar sin configuración manual. | RNF-13 | M | M |
| T-02 | Como desarrollador, quiero un pipeline de CI que ejecute lint, tipos y pruebas en cada PR, para no integrar código roto. | RNF-10, RNF-11 | M | M |
| T-03 | Como desarrollador, quiero un seed con un admin inicial y datos ficticios, para poder usar y demostrar el sistema desde el primer arranque. | RNF-19 | M | S |
| T-04 | Como desarrollador, quiero desplegar automáticamente `main` en los servicios gratuitos, para tener siempre una demo accesible. | RNF-03, RNF-08 | M | M |
| T-05 | Como desarrollador, quiero la API documentada con OpenAPI en `/docs`, para que cualquiera pueda explorarla. | RNF-14 | S | S |

---

## Orden sugerido de implementación

Un orden por dependencias, que luego se convierte en las fases de `docs/PLAN.md`:

1. **Cimientos:** T-01, T-02, T-03.
2. **Identidad:** HU-01, HU-02, HU-03, HU-04.
3. **Catálogo:** HU-07, HU-08, HU-09, HU-10.
4. **Núcleo del negocio:** HU-11, HU-12, HU-13 *(la parte más difícil; aquí se concentra el valor del proyecto)*.
5. **Operación:** HU-15, HU-16, HU-17.
6. **Despliegue:** T-04, T-05 y pulido para la demo.
7. **Deseables (S) y opcionales (C):** HU-05, HU-14, HU-18, HU-06, HU-19, HU-20.
