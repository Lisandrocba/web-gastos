/**
 * Forma de todas las respuestas de error de la API (la arma `plugins/error-handler.plugin.ts`).
 * Se usa en `schema.response` para documentar los errores de cada ruta: `401: errorResponseSchema`.
 * Definida en `@web-gastos/shared` para que el cliente HTTP del front la use también.
 */
export { errorResponseSchema, type ErrorResponse } from '@web-gastos/shared'
