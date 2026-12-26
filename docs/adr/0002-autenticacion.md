# ADR 0002: Autenticación con JWT

- **Estado:** Aceptada
- **Fecha:** 2026-12-26

## Contexto

La plataforma tiene tres roles (`student`, `coordinator`, `admin`) y el backend Node.js + Express atiende a un frontend SPA separado (Vite + React), con CORS restringido por `CORS_ORIGIN`. El requisito RF-02 pide iniciar y cerrar sesión, RF-03 restringe cada funcionalidad por rol y RNF-07 exige límite de peticiones en autenticación.

`docs/base-de-datos.md` (D-08) dejó abierta la posible tabla `sessions` con refresh tokens, condicionada a esta decisión.

Hay que elegir el mecanismo: sesión con cookie o JSON Web Token (JWT).

## Decisión

Usar **JWT** con **access token de corta vida**.

- El cliente lo envía en `Authorization: Bearer <token>`.
- El payload incluye como mínimo `sub` (id del usuario) y `role`; el resto de los datos se lee de la base de datos en el middleware.
- El secreto de firma vive en `.env` (`JWT_SECRET`), nunca en el código ni en `.env.example` con valor real.
- Firma simétrica (HS256) con `jsonwebtoken`. Si más adelante se añade otro servicio que deba verificar tokens, se evalúa pasar a RS256.
- **Cierre de sesión:** el access token es sin estado; el cliente lo elimina. Si se necesita revocación inmediata, se añade una lista de revocación o refresh tokens con rotación (ver "Pendiente").

Los detalles de vida del token, almacenamiento en el cliente y revocación se fijan al implementar HU-02 (tarea 1.2 del plan).

## Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| **Sesión con cookie** (`express-session` + `cookie` firmada) | El frontend (Vite) y el backend pueden desplegarse en dominios distintos (Vercel/Netlify y Render), lo que complica `SameSite`/`Domain`; añade estado en el servidor y un store (tabla o Redis). Válido, pero menos simple para el despliegue previsto. |
| **JWT con refresh token y rotación** | Más seguro para sesiones largas, pero suma almacenamiento, rotación y revocación. Diferido hasta que HU-02 lo requiera; el modelo admite añadirlo. |

## Consecuencias

**Positivas**
- Sin estado en el servidor: cualquier instancia del backend valida el token sin consultar una sesión.
- Encaja con el frontend SPA desacoplado y con el despliegue por separado.
- Se puede limitar por rol leyendo el token en el middleware de autorización (RF-03).

**Negativas y mitigaciones**
- Un access token robado es válido hasta que expira: vida corta (se define en HU-02) y transporte solo por HTTPS.
- No hay cierre de sesión servidor-side sin maquinaria extra: si el requisito de HU-02 lo exige (acceso a ruta protegida tras cerrar sesión), se valida que el cliente borre el token y se puede añadir revocación.
- Guardar el token en `localStorage` es vulnerable a XSS; alternativa en memoria/cookie `HttpOnly` se evalúa en HU-02. Como mínimo, React escapa por defecto y no se inyecta HTML.
- `is_active = false` debe comprobarse en el middleware (no basta con emitir el token) para que una cuenta desactivada pierda acceso (HU-04).
- El payload no debe incluir `password_hash` ni datos sensibles.

**Cambio en `docs/base-de-datos.md`:** D-08 se mantiene (sin tabla de sesiones por ahora) mientras no se usen refresh tokens con rotación.
