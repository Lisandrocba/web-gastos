import {
  findPasswordProblem,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USER_NAME_MAX_LENGTH,
} from '@web-gastos/shared'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { openAPI } from 'better-auth/plugins'
import type { FastifyBaseLogger } from 'fastify'
import { z } from 'zod'

import { appConfig } from '../../config/app.config.ts'
import {
  EMAIL_VERIFICATION_EXPIRES_IN_HOURS,
  EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
  GOOGLE_SIGN_IN_ERROR_WEB_PATH,
  GOOGLE_SIGN_IN_SUCCESS_WEB_PATH,
  VERIFY_EMAIL_WEB_PATH,
} from '../../config/auth.config.ts'
import type { PrismaClient } from '../../config/database.ts'
import type { Env } from '../../config/env.ts'
import type { MailSender } from '../../shared/mail/mail-sender.ts'
import { buildSocialProviders } from './google-provider.ts'
import { buildVerificationEmail } from './verification-email.ts'
import type { Auth, SessionUser } from './auth.types.ts'

interface CreateAuthDependencies {
  prisma: PrismaClient
  env: Env
  mailSender: MailSender
  logger: FastifyBaseLogger
}

export const AUTH_BASE_PATH = `${appConfig.apiPrefix}/auth`

/**
 * Configura Better Auth: email y contraseña con verificación obligatoria, Google solo si están
 * sus credenciales (con vinculación automática y verificación obligatoria propias, ver
 * specs/auth.md "Inicio de sesión con Google"), y el límite de intentos solo en producción.
 * Better Auth expone sus propios endpoints bajo AUTH_BASE_PATH (registro, login, logout, sesión,
 * verificación, Google).
 */
export function createAuth({ prisma, env, mailSender, logger }: CreateAuthDependencies) {
  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: [env.WEB_ORIGIN],
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
      // El registro no inicia sesión: la sesión se crea al verificar el email
      // (autoSignInAfterVerification). Así Better Auth responde igual ante un email repetido.
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    emailVerification: {
      sendOnSignUp: true,
      // Reenvía un mail nuevo si alguien intenta loguearse sin haber verificado la cuenta.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
      sendVerificationEmail: ({ user, token }) =>
        sendVerificationMail({ mailSender, logger, webOrigin: env.WEB_ORIGIN, user, token }),
    },
    account: {
      // Sin cifrar, quedarían en texto plano en la base (ver specs/auth.md, modelo de datos).
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        // No se vincula Google a una cuenta local sin verificar: evita que alguien prepare una
        // cuenta con el email ajeno esperando que la dueña real entre con Google (decisión LIS-17
        // "Cuenta existente con el mismo email"). Sin `trustedProviders`: la vinculación también
        // exige que Google informe el email verificado.
        requireLocalEmailVerified: true,
      },
    },
    // Vuelta de Google sin `state` parseable (cookie del flujo ausente, vencida o repetida): el
    // resto de los errores los arma el `state` guardado en `generateState` (ver auth.controller.ts).
    onAPIError: { errorURL: `${env.WEB_ORIGIN}${GOOGLE_SIGN_IN_ERROR_WEB_PATH}` },
    rateLimit: {
      enabled: env.NODE_ENV === 'production',
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body = ctx.body as Record<string, unknown> | undefined

        if (ctx.path === '/sign-up/email') return prepareSignUpBody(body)
        if (ctx.path === '/sign-in/social') return withGoogleSignInDefaults(body, env.WEB_ORIGIN)

        return undefined
      }),
    },
    socialProviders: buildSocialProviders(env),
    logger: { disabled: env.LOG_LEVEL === 'silent' },
    // Solo para generar el OpenAPI que se suma a /docs. Su página propia queda deshabilitada.
    plugins: [openAPI({ disableDefaultReference: true })],
  })
}

/**
 * El hook de registro solo corre sus propias validaciones si los datos básicos ya son correctos;
 * si no, deja que la validación del body de Better Auth responda `VALIDATION_ERROR` (orden de la
 * spec: datos faltantes o de otro tipo, primero que cualquier otro problema).
 */
function prepareSignUpBody(body: Record<string, unknown> | undefined) {
  if (!isValidSignUpBody(body)) return undefined

  const name = normalizeSignUpName(body.name)
  assertStrongPassword(body.password)

  return { context: { body: { ...body, name } } }
}

function isValidSignUpBody(
  body: Record<string, unknown> | undefined,
): body is { name: string; email: string; password: string } {
  if (!body) return false

  const { name, email, password } = body
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    return false
  }

  return z.email().safeParse(email).success
}

/**
 * Completa `callbackURL` y `errorCallbackURL` con las páginas de la web cuando no vienen (ver
 * specs/auth.md, "Vuelta a la web"): sin este hook, Better Auth los completaría con la propia
 * API (`callbackURL`) o con su página de error (`errorCallbackURL`). Solo actúa sobre los campos
 * que faltan (`undefined`); un valor de otro tipo se deja para que responda `VALIDATION_ERROR`.
 */
export function withGoogleSignInDefaults(
  body: Record<string, unknown> | undefined,
  webOrigin: string,
): { context: { body: Record<string, unknown> } } | undefined {
  if (!body) return undefined

  const defaults: Record<string, unknown> = {}
  if (body.callbackURL === undefined) {
    defaults.callbackURL = `${webOrigin}${GOOGLE_SIGN_IN_SUCCESS_WEB_PATH}`
  }
  if (body.errorCallbackURL === undefined) {
    defaults.errorCallbackURL = `${webOrigin}${GOOGLE_SIGN_IN_ERROR_WEB_PATH}`
  }

  if (Object.keys(defaults).length === 0) return undefined

  return { context: { body: { ...body, ...defaults } } }
}

const NAME_MIN_LENGTH = 1

/** Recorta el nombre y valida su largo. Lanza `APIError` si no cumple (ver specs/auth.md). */
export function normalizeSignUpName(name: string): string {
  const trimmedName = name.trim()

  if (trimmedName.length < NAME_MIN_LENGTH) {
    throw new APIError('BAD_REQUEST', { code: 'NAME_REQUIRED', message: 'Ingresá tu nombre' })
  }
  if (trimmedName.length > USER_NAME_MAX_LENGTH) {
    throw new APIError('BAD_REQUEST', {
      code: 'NAME_TOO_LONG',
      message: 'El nombre puede tener hasta 100 caracteres',
    })
  }

  return trimmedName
}

/** Valida la contraseña con la regla compartida de `shared`. Lanza `APIError` si no cumple. */
export function assertStrongPassword(password: string): void {
  const problem = findPasswordProblem(password)
  if (!problem) return

  throw new APIError('BAD_REQUEST', { code: problem, message: PASSWORD_PROBLEM_MESSAGES[problem] })
}

const PASSWORD_PROBLEM_MESSAGES = {
  PASSWORD_TOO_SHORT: 'La contraseña tiene que tener al menos 8 caracteres',
  PASSWORD_TOO_LONG: 'La contraseña puede tener hasta 128 caracteres',
  PASSWORD_TOO_WEAK: 'La contraseña tiene que tener al menos una letra y un número',
} as const

interface SendVerificationMailOptions {
  mailSender: MailSender
  logger: FastifyBaseLogger
  webOrigin: string
  user: { email: string; name: string }
  token: string
}

/**
 * Arma el link de verificación a la web (no el de Better Auth, que apunta a la API) y manda el
 * mail sin esperar la promesa: si el proveedor falla, se loguea y no cambia la respuesta del
 * registro ni del login (ver specs/auth.md, "Registro" y "Reenvío del mail").
 */
export async function sendVerificationMail({
  mailSender,
  logger,
  webOrigin,
  user,
  token,
}: SendVerificationMailOptions): Promise<void> {
  const link = `${webOrigin}${VERIFY_EMAIL_WEB_PATH}?token=${encodeURIComponent(token)}`
  const { subject, html, text } = buildVerificationEmail({
    name: user.name,
    link,
    expiresInHours: EMAIL_VERIFICATION_EXPIRES_IN_HOURS,
  })

  void mailSender.send({ to: user.email, subject, html, text }).catch((error: unknown) => {
    logger.error({ err: error, to: user.email }, 'No se pudo mandar el mail de verificación')
  })
}

/** Devuelve el usuario logueado según las cookies de la request, o null si no hay sesión. */
export async function getSessionUser(auth: Auth, headers: Headers): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}
