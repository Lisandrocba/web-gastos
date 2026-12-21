/** Nombre del esquema de seguridad de OpenAPI que representa la sesión de Better Auth. */
export const SESSION_COOKIE_SCHEME = 'sessionCookie'

/** Cookie donde Better Auth guarda el token de sesión. */
export const SESSION_COOKIE_NAME = 'better-auth.session_token'

/**
 * Va en `schema.security` de toda ruta protegida con `requireSession`, para que Swagger la
 * muestre con candado: `schema: { security: sessionSecurity, ... }`.
 */
export const sessionSecurity = [{ [SESSION_COOKIE_SCHEME]: [] }]
