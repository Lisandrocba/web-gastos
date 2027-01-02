const SECONDS_PER_HOUR = 3600

/**
 * Vencimiento del token de verificación de email. Una sola fuente para el token (Better Auth,
 * PR 2) y para el texto "El enlace vence en..." del mail.
 */
export const EMAIL_VERIFICATION_EXPIRES_IN_HOURS = 1
export const EMAIL_VERIFICATION_EXPIRES_IN_SECONDS =
  EMAIL_VERIFICATION_EXPIRES_IN_HOURS * SECONDS_PER_HOUR

/** Ruta de la web a la que apunta el link del mail de verificación. */
export const VERIFY_EMAIL_WEB_PATH = '/verificar-email'
