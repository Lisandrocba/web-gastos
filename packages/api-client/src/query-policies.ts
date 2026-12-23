import { isApiError } from './api-error.ts'

/** Hasta dos reintentos (tres intentos en total), como pide `specs/base-del-front.md`. */
export const MAX_QUERY_RETRIES = 2

const MIN_SERVER_ERROR_STATUS = 500
const UNAUTHORIZED_STATUS = 401
const UNAUTHORIZED_CODE = 'UNAUTHORIZED'

/**
 * Política de reintentos de las consultas (lecturas): reintenta fallos de red, de tiempo y
 * errores del servidor (5xx), hasta `MAX_QUERY_RETRIES` veces. Los errores 4xx y las respuestas
 * inesperadas no se reintentan, porque ya tienen un mensaje claro para mostrar enseguida.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false
  if (!isApiError(error)) return false
  if (error.kind === 'network' || error.kind === 'timeout') return true
  return error.kind === 'http' && (error.status ?? 0) >= MIN_SERVER_ERROR_STATUS
}

/**
 * La sesión vencida se reconoce por un 401 con código `UNAUTHORIZED` (lo que responde la API
 * cuando falta la sesión o venció), no por cualquier 401: así un login con contraseña incorrecta
 * no se confunde con una sesión vencida.
 */
export function isSessionExpiredError(error: unknown): boolean {
  if (!isApiError(error)) return false
  return error.status === UNAUTHORIZED_STATUS && error.code === UNAUTHORIZED_CODE
}
