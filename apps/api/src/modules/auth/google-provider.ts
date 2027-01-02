import { USER_NAME_MAX_LENGTH } from '@web-gastos/shared'

import type { Env } from '../../config/env.ts'

/** Los únicos campos del perfil de Google que necesita `googleUserName`. */
export interface GoogleUserProfile {
  name: string
  email: string
}

/**
 * Nombre de una cuenta nueva con Google: la misma regla de largo que el registro con email
 * (recortado, hasta `USER_NAME_MAX_LENGTH`). Si Google no manda nombre o queda vacío después de
 * recortar, se usa la parte del email anterior a la `@` (ver specs/auth.md, "Cuenta nueva").
 */
export function googleUserName({ name, email }: GoogleUserProfile): string {
  const trimmedName = name.trim()
  if (trimmedName.length > 0) return trimmedName.slice(0, USER_NAME_MAX_LENGTH)

  return email.split('@')[0] ?? email
}

/**
 * Arma el proveedor de Google de Better Auth, o ningún proveedor si faltan sus credenciales
 * (en producción son obligatorias, ver `config/env.ts`; sin ellas, `sign-in/social` responde
 * `404 PROVIDER_NOT_FOUND`).
 */
export function buildSocialProviders({ GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET }: Env) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return {}
  }

  return {
    google: {
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      // Siempre el selector de cuenta, para poder entrar con otra cuenta en una compu compartida.
      prompt: 'select_account' as const,
      // Verificar el email sigue siendo obligatorio, igual que con email y contraseña.
      requireEmailVerification: true,
      // Solo se acepta el flujo con redirect (ver specs/auth.md, "Qué no se acepta").
      disableIdTokenSignIn: true,
      mapProfileToUser: (profile: GoogleUserProfile) => ({ name: googleUserName(profile) }),
    },
  }
}
