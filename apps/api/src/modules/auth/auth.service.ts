import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { openAPI } from 'better-auth/plugins'

import { appConfig } from '../../config/app.config.ts'
import type { PrismaClient } from '../../config/database.ts'
import type { Env } from '../../config/env.ts'
import type { Auth, SessionUser } from './auth.types.ts'

interface CreateAuthDependencies {
  prisma: PrismaClient
  env: Env
}

export const AUTH_BASE_PATH = `${appConfig.apiPrefix}/auth`

/**
 * Configura Better Auth: email y contraseña siempre, y Google solo si están sus credenciales.
 * Better Auth expone sus propios endpoints bajo AUTH_BASE_PATH (registro, login, logout, sesión).
 */
export function createAuth({ prisma, env }: CreateAuthDependencies) {
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: [env.WEB_ORIGIN],
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
    },
    socialProviders: buildSocialProviders(env),
    // Solo para generar el OpenAPI que se suma a /docs. Su página propia queda deshabilitada.
    plugins: [openAPI({ disableDefaultReference: true })],
  })
}

function buildSocialProviders({ GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET }: Env) {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return {}
  }

  return {
    google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET },
  }
}

/** Devuelve el usuario logueado según las cookies de la request, o null si no hay sesión. */
export async function getSessionUser(auth: Auth, headers: Headers): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}
