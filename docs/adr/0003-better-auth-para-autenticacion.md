# 0003. Better Auth para autenticación

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Queremos login con email/contraseña y con Google, sesiones seguras y no escribir criptografía
ni flujos OAuth a mano.

## Decisión

Better Auth con el adapter de Prisma, montado en Fastify bajo `/api/auth/*`. Sesiones por cookie
(no JWT manual). Google se habilita solo si están `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

## Alternativas consideradas

- JWT propio con `@fastify/jwt`: más código sensible que mantener (hash, refresh, OAuth).
- Auth.js / Lucia: menor integración con Fastify o proyecto discontinuado.

## Consecuencias

- Las tablas `user`, `session`, `account` y `verification` las define Better Auth; si cambia su
  configuración, regenerar los modelos con su CLI y revisar el diff.
- Las rutas protegidas usan el hook `requireSession`, que deja el usuario en `request.user`.
- CORS acepta credenciales solo desde `WEB_ORIGIN`.
