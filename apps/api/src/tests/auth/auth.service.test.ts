import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@web-gastos/shared'
import { APIError } from 'better-auth/api'
import type { FastifyBaseLogger } from 'fastify'
import { describe, expect, it, vi } from 'vitest'

import { EMAIL_VERIFICATION_EXPIRES_IN_SECONDS } from '../../config/auth.config.ts'
import {
  assertStrongPassword,
  createAuth,
  getSessionUser,
  normalizeSignUpName,
  sendVerificationMail,
  withGoogleSignInDefaults,
} from '../../modules/auth/auth.service.ts'
import type { Auth } from '../../modules/auth/auth.types.ts'
import { VERIFICATION_EMAIL_SUBJECT } from '../../modules/auth/verification-email.ts'
import { createFakeMailSender } from '../helpers/fake-mail-sender.ts'
import { buildTestEnv, createFakePrisma } from '../helpers/test-app.ts'

const { mailSender } = createFakeMailSender()
const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() } as unknown as FastifyBaseLogger

/** Firma mínima del hook `hooks.before`, para llamarlo directo sin levantar Better Auth entero. */
type SignUpBeforeHook = (ctx: {
  path: string
  body?: Record<string, unknown>
}) => Promise<{ context: { body: Record<string, unknown> } } | undefined>

function buildAuth() {
  return createAuth({ prisma: createFakePrisma().prisma, env: buildTestEnv(), mailSender, logger })
}

describe('createAuth', () => {
  it('no configura Google si faltan sus credenciales', () => {
    const auth = createAuth({
      prisma: createFakePrisma().prisma,
      env: buildTestEnv(),
      mailSender,
      logger,
    })

    expect(auth.options.emailAndPassword.enabled).toBe(true)
    expect(auth.options.socialProviders).toEqual({})
  })

  it('no configura Google si solo está el client id', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env, mailSender, logger })

    expect(auth.options.socialProviders).toEqual({})
  })

  it('configura Google cuando están el client id y el secret', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env, mailSender, logger })

    // El resto de las opciones (prompt, requireEmailVerification, etc.) las prueba
    // tests/auth/google-provider.test.ts.
    expect(auth.options.socialProviders).toMatchObject({
      google: { clientId: 'id', clientSecret: 'secret' },
    })
  })

  it('el registro no inicia sesión (requireEmailVerification, sin autoSignIn) y usa el largo compartido', () => {
    const auth = buildAuth()

    expect(auth.options.emailAndPassword).toMatchObject({
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    })
  })

  it('reenvía el mail al loguearse sin verificar e inicia sesión al verificar, con el vencimiento de la constante', () => {
    const auth = buildAuth()

    expect(auth.options.emailVerification).toMatchObject({
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: EMAIL_VERIFICATION_EXPIRES_IN_SECONDS,
    })
  })

  it('habilita el límite de intentos en producción', () => {
    const env = buildTestEnv({
      NODE_ENV: 'production',
      RESEND_API_KEY: 'x',
      MAIL_FROM: 'x',
      GOOGLE_CLIENT_ID: 'x',
      GOOGLE_CLIENT_SECRET: 'x',
    })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env, mailSender, logger })

    expect(auth.options.rateLimit?.enabled).toBe(true)
  })

  it('deshabilita el límite de intentos fuera de producción', () => {
    const auth = buildAuth()

    expect(auth.options.rateLimit?.enabled).toBe(false)
  })

  it('confía solo en WEB_ORIGIN para origin y callbackURL (ver "Límite de intentos" en el test de integración)', () => {
    const env = buildTestEnv({ WEB_ORIGIN: 'http://localhost:5173' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env, mailSender, logger })

    expect(auth.options.trustedOrigins).toEqual(['http://localhost:5173'])
  })

  it('cifra los tokens de Google y exige el email local verificado para vincular, sin trustedProviders', () => {
    const auth = buildAuth()

    expect(auth.options.account).toMatchObject({
      encryptOAuthTokens: true,
      accountLinking: { enabled: true, requireLocalEmailVerified: true },
    })
    // Sin trustedProviders: la vinculación también exige que Google informe el email verificado
    // (ver specs/auth.md, decisión LIS-17 "la vinculación automática pide los dos emails").
    const accountLinking = auth.options.account?.accountLinking as { trustedProviders?: string[] }
    expect(accountLinking.trustedProviders).toBeUndefined()
  })

  it('una vuelta de Google sin state parseable redirige a la página de error de la web', () => {
    const env = buildTestEnv({ WEB_ORIGIN: 'http://localhost:5173' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env, mailSender, logger })

    expect(auth.options.onAPIError?.errorURL).toBe('http://localhost:5173/login')
  })
})

describe('withGoogleSignInDefaults', () => {
  const webOrigin = 'http://localhost:5173'

  it('sin body no hace nada', () => {
    expect(withGoogleSignInDefaults(undefined, webOrigin)).toBeUndefined()
  })

  it('completa callbackURL y errorCallbackURL con las páginas de la web si los dos faltan', () => {
    const result = withGoogleSignInDefaults({ provider: 'google' }, webOrigin)

    expect(result).toEqual({
      context: {
        body: {
          provider: 'google',
          callbackURL: 'http://localhost:5173/',
          errorCallbackURL: 'http://localhost:5173/login',
        },
      },
    })
  })

  it('respeta un callbackURL que ya viene y completa errorCallbackURL', () => {
    const result = withGoogleSignInDefaults(
      { provider: 'google', callbackURL: 'http://localhost:5173/espacios' },
      webOrigin,
    )

    expect(result?.context.body).toMatchObject({
      callbackURL: 'http://localhost:5173/espacios',
      errorCallbackURL: 'http://localhost:5173/login',
    })
  })

  it('respeta un errorCallbackURL que ya viene (con parámetros propios) y completa callbackURL', () => {
    const result = withGoogleSignInDefaults(
      { provider: 'google', errorCallbackURL: 'http://localhost:5173/login?desde=x' },
      webOrigin,
    )

    expect(result?.context.body).toMatchObject({
      callbackURL: 'http://localhost:5173/',
      errorCallbackURL: 'http://localhost:5173/login?desde=x',
    })
  })

  it('no hace nada si las dos URL ya vienen: no hay ningún default que completar', () => {
    const body = {
      provider: 'google',
      callbackURL: 'http://localhost:5173/a',
      errorCallbackURL: 'http://localhost:5173/b',
    }

    expect(withGoogleSignInDefaults(body, webOrigin)).toBeUndefined()
  })

  it('no toca un callbackURL de otro tipo: deja que Better Auth responda VALIDATION_ERROR', () => {
    const result = withGoogleSignInDefaults({ provider: 'google', callbackURL: 123 }, webOrigin)

    expect(result?.context.body.callbackURL).toBe(123)
    expect(result?.context.body.errorCallbackURL).toBe('http://localhost:5173/login')
  })
})

describe('hook de registro (hooks.before)', () => {
  function beforeHook(): SignUpBeforeHook {
    const auth = buildAuth()
    const hook = auth.options.hooks?.before
    if (!hook) throw new Error('createAuth no configuró hooks.before')
    return hook as unknown as SignUpBeforeHook
  }

  it('no hace nada si la ruta no es /sign-up/email', async () => {
    const result = await beforeHook()({
      path: '/sign-in/email',
      body: { email: 'ana@example.com', password: 'secreta123' },
    })

    expect(result).toBeUndefined()
  })

  it('no hace nada si falta el body', async () => {
    const result = await beforeHook()({ path: '/sign-up/email' })

    expect(result).toBeUndefined()
  })

  it.each(['name', 'email', 'password'])(
    'no hace nada si "%s" no es un string (deja que responda VALIDATION_ERROR)',
    async (field) => {
      const body = { name: 'Ana', email: 'ana@example.com', password: 'secreta123', [field]: 123 }

      const result = await beforeHook()({ path: '/sign-up/email', body })

      expect(result).toBeUndefined()
    },
  )

  it('no hace nada si el email no tiene formato válido', async () => {
    const result = await beforeHook()({
      path: '/sign-up/email',
      body: { name: 'Ana', email: 'no-es-un-email', password: 'secreta123' },
    })

    expect(result).toBeUndefined()
  })

  it('normaliza el nombre y devuelve el body transformado cuando los datos son válidos', async () => {
    const result = await beforeHook()({
      path: '/sign-up/email',
      body: { name: '  Ana  ', email: 'ana@example.com', password: 'secreta123' },
    })

    expect(result).toEqual({
      context: { body: { name: 'Ana', email: 'ana@example.com', password: 'secreta123' } },
    })
  })

  it('lanza APIError NAME_REQUIRED si el nombre queda vacío después de recortar', async () => {
    const body = { name: '   ', email: 'ana@example.com', password: 'secreta123' }

    await expect(beforeHook()({ path: '/sign-up/email', body })).rejects.toMatchObject({
      status: 'BAD_REQUEST',
      body: { code: 'NAME_REQUIRED' },
    })
  })

  it('lanza APIError con el código de la contraseña inválida', async () => {
    const body = { name: 'Ana', email: 'ana@example.com', password: 'corta1' }

    await expect(beforeHook()({ path: '/sign-up/email', body })).rejects.toMatchObject({
      status: 'BAD_REQUEST',
      body: { code: 'PASSWORD_TOO_SHORT' },
    })
  })
})

describe('normalizeSignUpName', () => {
  it('recorta los espacios de adelante y atrás', () => {
    expect(normalizeSignUpName('  Ana  ')).toBe('Ana')
  })

  it.each(['', '   '])('lanza APIError NAME_REQUIRED con el nombre "%s"', (name) => {
    expect(() => normalizeSignUpName(name)).toThrow(APIError)
    try {
      normalizeSignUpName(name)
    } catch (error) {
      expect(error).toMatchObject({ status: 'BAD_REQUEST', body: { code: 'NAME_REQUIRED' } })
    }
  })

  it('acepta un nombre de exactamente 100 caracteres', () => {
    const name = 'a'.repeat(100)
    expect(normalizeSignUpName(name)).toBe(name)
  })

  it('lanza APIError NAME_TOO_LONG con 101 caracteres', () => {
    const name = 'a'.repeat(101)

    try {
      normalizeSignUpName(name)
      expect.unreachable('tenía que lanzar')
    } catch (error) {
      expect(error).toMatchObject({ status: 'BAD_REQUEST', body: { code: 'NAME_TOO_LONG' } })
    }
  })
})

describe('assertStrongPassword', () => {
  it('no lanza con una contraseña válida', () => {
    expect(() => assertStrongPassword('secreta123')).not.toThrow()
  })

  it.each([
    ['abc', 'PASSWORD_TOO_SHORT'],
    [`${'a'.repeat(127)}12`, 'PASSWORD_TOO_LONG'],
    ['solamenteletras', 'PASSWORD_TOO_WEAK'],
  ])('lanza APIError con el código de findPasswordProblem para "%s"', (password, code) => {
    try {
      assertStrongPassword(password)
      expect.unreachable('tenía que lanzar')
    } catch (error) {
      expect(error).toMatchObject({ status: 'BAD_REQUEST', body: { code } })
    }
  })
})

describe('sendVerificationMail', () => {
  it('manda el mail a la cuenta con el link de verificación (token codificado)', async () => {
    const fake = createFakeMailSender()
    const user = { email: 'ana@example.com', name: 'Ana' }

    await sendVerificationMail({
      mailSender: fake.mailSender,
      logger,
      webOrigin: 'http://localhost:5173',
      user,
      token: 'token con espacios',
    })

    await vi.waitFor(() => expect(fake.sentMails).toHaveLength(1))
    expect(fake.sentMails[0]).toMatchObject({
      to: 'ana@example.com',
      subject: VERIFICATION_EMAIL_SUBJECT,
    })
    expect(fake.sentMails[0]?.text).toContain(
      'http://localhost:5173/verificar-email?token=token%20con%20espacios',
    )
  })

  it('si el proveedor de mails falla, no lanza y loguea el error', async () => {
    const fake = createFakeMailSender({ failing: true })
    const errorLogger = { error: vi.fn() } as unknown as FastifyBaseLogger
    const user = { email: 'ana@example.com', name: 'Ana' }

    await expect(
      sendVerificationMail({
        mailSender: fake.mailSender,
        logger: errorLogger,
        webOrigin: 'http://localhost:5173',
        user,
        token: 'abc',
      }),
    ).resolves.toBeUndefined()

    await vi.waitFor(() =>
      expect(errorLogger.error).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'ana@example.com' }),
        'No se pudo mandar el mail de verificación',
      ),
    )
  })
})

describe('getSessionUser', () => {
  function fakeAuthWithSession(session: unknown) {
    return { api: { getSession: vi.fn().mockResolvedValue(session) } } as unknown as Auth
  }

  it('devuelve el usuario de la sesión', async () => {
    const user = { id: 'user-1', email: 'ana@example.com' }

    await expect(getSessionUser(fakeAuthWithSession({ user }), new Headers())).resolves.toEqual(
      user,
    )
  })

  it('devuelve null si no hay sesión', async () => {
    await expect(getSessionUser(fakeAuthWithSession(null), new Headers())).resolves.toBeNull()
  })
})
