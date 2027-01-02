/**
 * Reglas de contraseña y nombre que comparten el registro (LIS-16), la recuperación de
 * contraseña (LIS-19), el cambio de contraseña (LIS-20) y el formulario del front (LIS-22).
 * Ver `specs/auth.md`.
 */

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const USER_NAME_MAX_LENGTH = 100

/** Cuenta como letra cualquier letra Unicode (incluye `ñ` y las acentuadas). */
export const PASSWORD_LETTER_PATTERN = /\p{L}/u
/** Cuenta como número solo los dígitos `0` a `9`. */
export const PASSWORD_DIGIT_PATTERN = /[0-9]/

export const PASSWORD_PROBLEMS = [
  'PASSWORD_TOO_SHORT',
  'PASSWORD_TOO_LONG',
  'PASSWORD_TOO_WEAK',
] as const
export type PasswordProblem = (typeof PASSWORD_PROBLEMS)[number]

/**
 * Primer problema de una contraseña nueva, en el orden en que hay que informarlo: largo antes
 * que composición. `null` si la contraseña es válida. No se aplica al iniciar sesión.
 */
export function findPasswordProblem(password: string): PasswordProblem | null {
  if (password.length < PASSWORD_MIN_LENGTH) return 'PASSWORD_TOO_SHORT'
  if (password.length > PASSWORD_MAX_LENGTH) return 'PASSWORD_TOO_LONG'

  const hasLetter = PASSWORD_LETTER_PATTERN.test(password)
  const hasDigit = PASSWORD_DIGIT_PATTERN.test(password)
  if (!hasLetter || !hasDigit) return 'PASSWORD_TOO_WEAK'

  return null
}

/**
 * `code` que puede traer `?error=` en la vuelta de `GET /api/auth/callback/google` (LIS-17, ver
 * specs/auth.md "Errores de la vuelta de Google"). Los usa la API para traducir los códigos de
 * Better Auth y la web (LIS-22) para elegir el mensaje que muestra.
 */
export const GOOGLE_SIGN_IN_ERROR_CODES = [
  'GOOGLE_SIGN_IN_CANCELLED',
  'ACCOUNT_NOT_LINKED',
  'EMAIL_NOT_VERIFIED',
  'GOOGLE_SIGN_IN_FAILED',
] as const
export type GoogleSignInErrorCode = (typeof GOOGLE_SIGN_IN_ERROR_CODES)[number]
