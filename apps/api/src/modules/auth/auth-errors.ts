import type { ErrorResponse } from '../../shared/schemas/error-response.schema.ts'

const INTERNAL_SERVER_ERROR_STATUS = 500
const TOO_MANY_REQUESTS_STATUS = 429

const INTERNAL_SERVER_ERROR_MESSAGE = 'Ocurrió un error inesperado'
const TOO_MANY_REQUESTS_MESSAGE =
  'Hiciste demasiados intentos. Esperá unos segundos y probá de nuevo'
const UNKNOWN_ERROR_MESSAGE = 'No pudimos completar la operación'
const ORIGIN_NOT_ALLOWED_MESSAGE = 'La solicitud no viene de un origen permitido'

/**
 * Mensajes en español para cada `code` que puede devolver `/api/auth/*` (tabla "Errores" de
 * `specs/auth.md`). Un flujo nuevo de Better Auth (por ejemplo, el reset de contraseña de
 * LIS-19) suma sus mensajes acá.
 */
export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Los datos enviados no son válidos',
  NAME_REQUIRED: 'Ingresá tu nombre',
  NAME_TOO_LONG: 'El nombre puede tener hasta 100 caracteres',
  PASSWORD_TOO_SHORT: 'La contraseña tiene que tener al menos 8 caracteres',
  PASSWORD_TOO_LONG: 'La contraseña puede tener hasta 128 caracteres',
  PASSWORD_TOO_WEAK: 'La contraseña tiene que tener al menos una letra y un número',
  FAILED_TO_CREATE_USER: 'No pudimos crear la cuenta. Probá de nuevo',
  INVALID_TOKEN: 'El enlace no es válido. Pedí uno nuevo',
  TOKEN_EXPIRED: 'El enlace venció. Pedí uno nuevo',
  USER_NOT_FOUND: 'El enlace no es válido. Pedí uno nuevo',
  EMAIL_ALREADY_VERIFIED: 'Tu email ya está confirmado',
  EMAIL_MISMATCH: 'El email no coincide con el de tu sesión',
  INVALID_EMAIL: 'El email no es válido',
  INVALID_EMAIL_OR_PASSWORD: 'El email o la contraseña no son correctos',
  EMAIL_NOT_VERIFIED: 'Tenés que confirmar tu email. Te mandamos un enlace nuevo',
  INVALID_ORIGIN: ORIGIN_NOT_ALLOWED_MESSAGE,
  MISSING_OR_NULL_ORIGIN: ORIGIN_NOT_ALLOWED_MESSAGE,
  CROSS_SITE_NAVIGATION_LOGIN_BLOCKED: ORIGIN_NOT_ALLOWED_MESSAGE,
  INVALID_CALLBACK_URL: ORIGIN_NOT_ALLOWED_MESSAGE,
  // LIS-17 (inicio de sesión con Google):
  INVALID_ERROR_CALLBACK_URL: ORIGIN_NOT_ALLOWED_MESSAGE,
  INVALID_NEW_USER_CALLBACK_URL: ORIGIN_NOT_ALLOWED_MESSAGE,
  PROVIDER_NOT_FOUND: 'El inicio de sesión con ese proveedor no está disponible',
  ID_TOKEN_NOT_SUPPORTED: 'Esta forma de iniciar sesión no está disponible',
  TOO_MANY_REQUESTS: TOO_MANY_REQUESTS_MESSAGE,
  INTERNAL_SERVER_ERROR: INTERNAL_SERVER_ERROR_MESSAGE,
}

const DEFAULT_GENERIC_ERROR = { code: 'BAD_REQUEST', message: 'La solicitud no es válida' }

/** Mensaje genérico por status para la rara respuesta de Better Auth que no manda `code`. */
const GENERIC_ERRORS_BY_STATUS: Record<number, { code: string; message: string }> = {
  400: DEFAULT_GENERIC_ERROR,
  401: { code: 'UNAUTHORIZED', message: 'Tenés que iniciar sesión' },
  403: { code: 'FORBIDDEN', message: 'No tenés permiso para hacer esto' },
  404: { code: 'NOT_FOUND', message: 'No encontramos lo que buscabas' },
  409: { code: 'CONFLICT', message: 'Hay un conflicto con el estado actual' },
}

function errorBody(code: string, message: string): ErrorResponse {
  return { error: { code, message } }
}

function readCode(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || !('code' in body)) return undefined

  const { code } = body
  return typeof code === 'string' ? code : undefined
}

/**
 * Traduce el cuerpo de error que manda Better Auth (`{ code, message }` en inglés, o solo
 * `{ message }` en el 429 del límite de intentos) a la forma `{ error: { code, message } }` en
 * español de la API. Conserva el status y el `code` original; un error inesperado nunca expone
 * su mensaje real (ver spec "Errores").
 */
export function toAuthErrorBody(status: number, body: unknown): ErrorResponse {
  if (status >= INTERNAL_SERVER_ERROR_STATUS) {
    return errorBody('INTERNAL_SERVER_ERROR', INTERNAL_SERVER_ERROR_MESSAGE)
  }

  if (status === TOO_MANY_REQUESTS_STATUS) {
    return errorBody('TOO_MANY_REQUESTS', TOO_MANY_REQUESTS_MESSAGE)
  }

  const code = readCode(body)
  if (!code) {
    const generic = GENERIC_ERRORS_BY_STATUS[status] ?? DEFAULT_GENERIC_ERROR
    return errorBody(generic.code, generic.message)
  }

  return errorBody(code, AUTH_ERROR_MESSAGES[code] ?? UNKNOWN_ERROR_MESSAGE)
}
