import type { GoogleSignInErrorCode } from '@web-gastos/shared'

const ERROR_QUERY_PARAM = 'error'
const ERROR_DESCRIPTION_QUERY_PARAM = 'error_description'
const DEFAULT_ERROR_CODE: GoogleSignInErrorCode = 'GOOGLE_SIGN_IN_FAILED'
/** Base ficticia para poder usar `URL` con direcciones relativas (`/login?...`). */
const RELATIVE_URL_BASE = 'http://localhost'

/**
 * Traduce cada `error` que puede mandar Better Auth (o Google) en la vuelta del callback a uno
 * de los cuatro `code` propios de `GOOGLE_SIGN_IN_ERROR_CODES` (ver specs/auth.md, "Errores de
 * la vuelta de Google"). Cualquier otro código (state inválido, código rechazado, error
 * inesperado) cae en el genérico `GOOGLE_SIGN_IN_FAILED`.
 */
const BETTER_AUTH_TO_GOOGLE_SIGN_IN_ERROR: Record<string, GoogleSignInErrorCode> = {
  access_denied: 'GOOGLE_SIGN_IN_CANCELLED',
  account_not_linked: 'ACCOUNT_NOT_LINKED',
  email_not_verified: 'EMAIL_NOT_VERIFIED',
}

export function toGoogleSignInErrorCode(betterAuthErrorCode: string): GoogleSignInErrorCode {
  return BETTER_AUTH_TO_GOOGLE_SIGN_IN_ERROR[betterAuthErrorCode] ?? DEFAULT_ERROR_CODE
}

export interface WebGoogleRedirect {
  /** La misma dirección, con `error` traducido y sin `error_description` (si traía error). */
  location: string
  /** El `code` original de Better Auth/Google, para loguearlo; `null` si la vuelta fue exitosa. */
  originalErrorCode: string | null
}

/**
 * Reescribe la dirección de vuelta que arma Better Auth: si trae `?error=`, lo reemplaza por uno
 * de los cuatro `code` propios y saca `error_description`, conservando el resto de los
 * parámetros (ver specs/auth.md, "Vuelta a la web"). Una dirección de éxito (sin `error`) vuelve
 * igual. Soporta direcciones relativas, que se devuelven relativas.
 */
export function toWebGoogleRedirect(location: string): WebGoogleRedirect {
  const url = new URL(location, RELATIVE_URL_BASE)
  const originalErrorCode = url.searchParams.get(ERROR_QUERY_PARAM)

  if (!originalErrorCode) {
    return { location, originalErrorCode: null }
  }

  url.searchParams.set(ERROR_QUERY_PARAM, toGoogleSignInErrorCode(originalErrorCode))
  url.searchParams.delete(ERROR_DESCRIPTION_QUERY_PARAM)

  return { location: toSameShapeAsInput(location, url), originalErrorCode }
}

function isRelativeUrl(location: string): boolean {
  return location.startsWith('/')
}

function toSameShapeAsInput(originalLocation: string, url: URL): string {
  if (!isRelativeUrl(originalLocation)) return url.toString()

  return `${url.pathname}${url.search}${url.hash}`
}
