import { randomUUID } from 'node:crypto'

import { verifyPassword } from 'better-auth/crypto'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PrismaClient } from '../../config/database.ts'
import type { Env } from '../../config/env.ts'
import { AUTH_ERROR_MESSAGES } from '../../modules/auth/auth-errors.ts'
import { createFakeMailSender } from '../helpers/fake-mail-sender.ts'
import { buildTestApp, buildTestEnv } from '../helpers/test-app.ts'
import { createTestPrisma } from '../helpers/test-database.ts'

const WEB_ORIGIN = 'http://localhost:5173'
const VALID_PASSWORD = 'secreta-123'
const VALID_NAME = 'Ana'
const SESSION_COOKIE_NAME = 'better-auth.session_token'
const ONE_HOUR_MS = 60 * 60 * 1000
const ONE_SECOND_MS = 1000

type TestApp = Awaited<ReturnType<typeof buildTestApp>>
type InjectResponse = Awaited<ReturnType<TestApp['inject']>>

interface AuthUserBody {
  id: string
  name: string
  email: string
  emailVerified: boolean
}

interface SignUpResponseBody {
  token: string | null
  user: AuthUserBody
}

interface AuthErrorBody {
  error: { code: string; message: string }
}

function signUpBody(response: InjectResponse): SignUpResponseBody {
  return response.json<SignUpResponseBody>()
}

function errorBody(response: InjectResponse): AuthErrorBody {
  return response.json<AuthErrorBody>()
}

/**
 * Registro, verificación, login, reenvío, contraseñas y límite de intentos de
 * `/api/auth/*` contra la base real (ver specs/auth.md). Cada test usa un email único y
 * borra por `id` los usuarios que crea: la cascada de la migración se lleva `account` y
 * `session`.
 */
describe('auth: registro, verificación, login e "quién soy" (integración)', () => {
  let prisma: PrismaClient
  let createdUserIds: string[] = []

  beforeAll(async () => {
    prisma = await createTestPrisma()
  })

  afterEach(async () => {
    if (createdUserIds.length === 0) return

    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } })
    createdUserIds = []
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  function uniqueEmail(): string {
    return `ana-${randomUUID()}@example.com`
  }

  async function buildAppWithMail(envOverrides: Partial<Record<keyof Env, string>> = {}) {
    const fake = createFakeMailSender()
    const app = await buildTestApp({
      prisma,
      mailSender: fake.mailSender,
      env: buildTestEnv(envOverrides),
    })
    return { app, ...fake }
  }

  function signUp(app: TestApp, payload: Record<string, unknown>) {
    return app.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      headers: { origin: WEB_ORIGIN },
      payload,
    })
  }

  function signIn(
    app: TestApp,
    payload: Record<string, unknown>,
    extraHeaders: Record<string, string> = {},
  ) {
    return app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: WEB_ORIGIN, ...extraHeaders },
      payload,
    })
  }

  function verifyEmailToken(app: TestApp, token: string) {
    return app.inject({
      method: 'GET',
      url: `/api/auth/verify-email?token=${encodeURIComponent(token)}`,
    })
  }

  function sendVerificationEmail(
    app: TestApp,
    email: string,
    extraHeaders: Record<string, string> = {},
  ) {
    return app.inject({
      method: 'POST',
      url: '/api/auth/send-verification-email',
      headers: { origin: WEB_ORIGIN, ...extraHeaders },
      payload: { email },
    })
  }

  function getMe(app: TestApp, cookie?: string) {
    return app.inject({
      method: 'GET',
      url: '/api/users/me',
      headers: cookie ? { cookie } : {},
    })
  }

  function sessionCookieHeader(
    response: Awaited<ReturnType<TestApp['inject']>>,
  ): string | undefined {
    const cookie = response.cookies.find((item) => item.name === SESSION_COOKIE_NAME)
    return cookie ? `${cookie.name}=${cookie.value}` : undefined
  }

  /** Registra un usuario nuevo con datos válidos y lo suma a la lista a borrar. */
  async function registerUser(
    app: TestApp,
    overrides: Partial<{ name: string; email: string; password: string }> = {},
  ) {
    const email = overrides.email ?? uniqueEmail()
    const response = await signUp(app, {
      name: VALID_NAME,
      password: VALID_PASSWORD,
      ...overrides,
      email,
    })

    if (response.statusCode === 200) {
      createdUserIds.push(signUpBody(response).user.id)
    }

    return { response, email }
  }

  /** Registra, espera el mail y verifica la cuenta; devuelve el email y la cookie de sesión. */
  async function registerAndVerify(
    app: TestApp,
    sentMails: ReturnType<typeof createFakeMailSender>['sentMails'],
    findVerificationToken: ReturnType<typeof createFakeMailSender>['findVerificationToken'],
    overrides: Partial<{ name: string; email: string; password: string }> = {},
  ) {
    const { email } = await registerUser(app, overrides)
    await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))

    const token = findVerificationToken(email)
    const verifyResponse = await verifyEmailToken(app, token)

    return {
      email,
      password: overrides.password ?? VALID_PASSWORD,
      cookie: sessionCookieHeader(verifyResponse),
      verifyResponse,
    }
  }

  describe('Registro', () => {
    it('responde 200 con token: null, el usuario sin verificar, sin cookie, y manda un mail', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const email = uniqueEmail()

      const { response } = await registerUser(app, { email })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        token: null,
        user: { email, emailVerified: false },
      })
      expect(response.cookies).toHaveLength(0)
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      expect(findVerificationToken(email)).toBeTruthy()
      await app.close()
    })

    it('después del registro, GET /api/users/me sin cookie responde 401 (el registro no inicia sesión)', async () => {
      const { app } = await buildAppWithMail()
      await registerUser(app)

      const response = await getMe(app)

      expect(response.statusCode).toBe(401)
      await app.close()
    })

    it('guarda el email en minúsculas y recorta el nombre', async () => {
      const { app } = await buildAppWithMail()
      const email = `Ana-${randomUUID()}@Example.COM`

      const { response } = await registerUser(app, { email, name: '  Ana  ' })

      expect(signUpBody(response).user.email).toBe(email.toLowerCase())
      expect(signUpBody(response).user.name).toBe('Ana')
      await app.close()
    })

    it('con un email ya registrado (otras mayúsculas y otra contraseña) responde igual, sin crear otro usuario ni mandar mail, y conserva la contraseña vieja', async () => {
      const { app, sentMails } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      sentMails.length = 0

      const response = await signUp(app, {
        name: 'Otro Nombre',
        email: email.toUpperCase(),
        password: 'otra-contraseña-999',
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ token: null, user: { emailVerified: false } })
      const usersWithEmail = await prisma.user.findMany({ where: { email } })
      expect(usersWithEmail).toHaveLength(1)
      const accounts = await prisma.account.findMany({ where: { userId: usersWithEmail[0]?.id } })
      await expect(
        verifyPassword({ hash: accounts[0]?.password ?? '', password: VALID_PASSWORD }),
      ).resolves.toBe(true)
      // Darle una vuelta al loop de eventos para asegurarse de que, si algo mandara un mail
      // de forma asincrónica, ya hubiera llegado a sentMails.
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })

    it.each([
      ['PASSWORD_TOO_SHORT', 'corta1'],
      ['PASSWORD_TOO_LONG', `${'a'.repeat(127)}12`],
      ['PASSWORD_TOO_WEAK', 'solamenteletras'],
      ['PASSWORD_TOO_WEAK', '12345678'],
    ])('responde 400 %s y no crea el usuario', async (code: string, password: string) => {
      const { app } = await buildAppWithMail()
      const email = uniqueEmail()

      const response = await signUp(app, { name: VALID_NAME, email, password })

      expect(response.statusCode).toBe(400)
      expect(response.json()).toEqual({
        error: { code, message: AUTH_ERROR_MESSAGES[code] },
      })
      await expect(prisma.user.findUnique({ where: { email } })).resolves.toBeNull()
      await app.close()
    })

    it.each(['abcdef12', `${'a'.repeat(126)}12`, 'ñandú2024'])(
      'acepta la contraseña válida "%s"',
      async (password) => {
        const { app } = await buildAppWithMail()

        const { response } = await registerUser(app, { password })

        expect(response.statusCode).toBe(200)
        await app.close()
      },
    )

    it('con la contraseña "abc" (corta y sin número), la regla de largo gana: PASSWORD_TOO_SHORT', async () => {
      const { app } = await buildAppWithMail()

      const response = await signUp(app, {
        name: VALID_NAME,
        email: uniqueEmail(),
        password: 'abc',
      })

      expect(response.json()).toMatchObject({ error: { code: 'PASSWORD_TOO_SHORT' } })
      await app.close()
    })

    it('responde 400 VALIDATION_ERROR con un email de formato inválido', async () => {
      const { app } = await buildAppWithMail()

      const response = await signUp(app, {
        name: VALID_NAME,
        email: 'no-es-un-email',
        password: VALID_PASSWORD,
      })

      expect(response.statusCode).toBe(400)
      expect(errorBody(response).error.code).toBe('VALIDATION_ERROR')
      await app.close()
    })

    it.each(['name', 'email', 'password'])(
      'responde 400 VALIDATION_ERROR si falta "%s" (gana sobre la contraseña débil)',
      async (missingField) => {
        const { app } = await buildAppWithMail()
        const body: Record<string, unknown> = {
          name: VALID_NAME,
          email: uniqueEmail(),
          password: 'débil',
        }
        delete body[missingField]

        const response = await signUp(app, body)

        expect(response.statusCode).toBe(400)
        expect(errorBody(response).error.code).toBe('VALIDATION_ERROR')
        await app.close()
      },
    )

    it('responde 400 NAME_REQUIRED con un nombre vacío o de solo espacios', async () => {
      const { app } = await buildAppWithMail()

      const response = await signUp(app, {
        name: '   ',
        email: uniqueEmail(),
        password: VALID_PASSWORD,
      })

      expect(response.json()).toMatchObject({ error: { code: 'NAME_REQUIRED' } })
      await app.close()
    })

    it('responde 400 NAME_TOO_LONG con un nombre de 101 caracteres después de recortar', async () => {
      const { app } = await buildAppWithMail()

      const response = await signUp(app, {
        name: `  ${'a'.repeat(101)}  `,
        email: uniqueEmail(),
        password: VALID_PASSWORD,
      })

      expect(response.json()).toMatchObject({ error: { code: 'NAME_TOO_LONG' } })
      await app.close()
    })

    it('si el proveedor de mails falla, responde 200 igual y el usuario queda creado sin verificar', async () => {
      const email = uniqueEmail()
      const failingMail = createFakeMailSender({ failing: true })
      const app = await buildTestApp({ prisma, mailSender: failingMail.mailSender })

      const { response } = await registerUser(app, { email })

      expect(response.statusCode).toBe(200)
      const created = await prisma.user.findUniqueOrThrow({ where: { email } })
      expect(created.emailVerified).toBe(false)
      await app.close()
    })

    // INVALID_ORIGIN, MISSING_OR_NULL_ORIGIN, CROSS_SITE_NAVIGATION_LOGIN_BLOCKED e
    // INVALID_CALLBACK_URL no se pueden probar por integración acá: Better Auth desactiva el
    // chequeo de origen/CSRF cuando el `process.env.NODE_ENV` real del proceso es "test"
    // (`skipOriginCheck` en `@better-auth/core/src/env/env-impl.ts`), sin importar el `NODE_ENV`
    // que le pasamos a `createAuth` en `env`. Vitest corre siempre con `NODE_ENV=test`. Quedan
    // cubiertos por `auth.service.test.ts` (que `trustedOrigins` incluye `WEB_ORIGIN`) y por
    // `auth-errors.test.ts` (la traducción de esos `code` a su mensaje en español). Ver el
    // reporte de tests para más detalle.
  })

  describe('Mail de verificación', () => {
    it('va al email de la cuenta, desde MAIL_FROM, con el asunto "Confirmá tu email en Web Gastos"', async () => {
      const { app, sentMails } = await buildAppWithMail()
      const email = uniqueEmail()

      await registerUser(app, { email })

      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const mail = sentMails.find((item) => item.to === email)
      expect(mail?.subject).toBe('Confirmá tu email en Web Gastos')
      await app.close()
    })
  })

  describe('Verificación de email', () => {
    it('con el token del mail responde 200 status: true, deja la cookie de sesión y verifica la cuenta', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, verifyResponse } = await registerAndVerify(
        app,
        sentMails,
        findVerificationToken,
      )

      expect(verifyResponse.statusCode).toBe(200)
      expect(verifyResponse.json()).toEqual({ status: true, user: null })
      const cookie = verifyResponse.cookies.find((item) => item.name === SESSION_COOKIE_NAME)
      expect(cookie).toMatchObject({ httpOnly: true })
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      expect(user.emailVerified).toBe(true)
      await app.close()
    })

    it('con la cookie que dejó la verificación, GET /api/users/me responde 200 con los datos de ese usuario', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, cookie } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await getMe(app, cookie)

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ name: VALID_NAME, email })
      await app.close()
    })

    it('con un token de una cuenta ya verificada responde 200 status: true y no crea otra sesión', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const token = findVerificationToken(email)
      await verifyEmailToken(app, token)

      const secondResponse = await verifyEmailToken(app, token)

      expect(secondResponse.statusCode).toBe(200)
      expect(secondResponse.json()).toEqual({ status: true, user: null })
      expect(secondResponse.cookies).toHaveLength(0)
      await app.close()
    })

    it('con un token de más de 1 hora responde 401 TOKEN_EXPIRED y la cuenta sigue sin verificar', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const token = findVerificationToken(email)

      vi.useFakeTimers({ toFake: ['Date'] })
      try {
        vi.setSystemTime(new Date(Date.now() + ONE_HOUR_MS + ONE_SECOND_MS))
        const response = await verifyEmailToken(app, token)

        expect(response.statusCode).toBe(401)
        expect(response.json()).toMatchObject({ error: { code: 'TOKEN_EXPIRED' } })
      } finally {
        vi.useRealTimers()
      }
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      expect(user.emailVerified).toBe(false)
      await app.close()
    })

    it('con un token adulterado responde 401 INVALID_TOKEN', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const token = findVerificationToken(email)

      const response = await verifyEmailToken(app, `${token}adulterado`)

      expect(response.statusCode).toBe(401)
      expect(response.json()).toMatchObject({ error: { code: 'INVALID_TOKEN' } })
      await app.close()
    })

    it('responde 400 VALIDATION_ERROR sin token', async () => {
      const { app } = await buildAppWithMail()

      const response = await app.inject({ method: 'GET', url: '/api/auth/verify-email' })

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
      await app.close()
    })
  })

  describe('Reenvío', () => {
    it('con una cuenta sin verificar responde 200 status: true y manda un mail nuevo cuyo token verifica la cuenta', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      sentMails.length = 0

      const response = await sendVerificationEmail(app, email)

      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({ status: true })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const newToken = findVerificationToken(email)
      const verifyResponse = await verifyEmailToken(app, newToken)
      expect(verifyResponse.statusCode).toBe(200)
      await app.close()
    })

    it('con un email sin cuenta responde igual (200 status: true) y no manda ningún mail', async () => {
      const { app, sentMails } = await buildAppWithMail()

      const response = await sendVerificationEmail(app, uniqueEmail())

      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({ status: true })
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })

    it('con el email de una cuenta ya verificada responde igual y no manda ningún mail', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email } = await registerAndVerify(app, sentMails, findVerificationToken)
      sentMails.length = 0

      const response = await sendVerificationEmail(app, email)

      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({ status: true })
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })

    it('responde 400 VALIDATION_ERROR con un email de formato inválido', async () => {
      const { app } = await buildAppWithMail()

      const response = await sendVerificationEmail(app, 'no-es-un-email')

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
      await app.close()
    })

    it('con sesión y el email ya verificado de la propia cuenta responde 400 EMAIL_ALREADY_VERIFIED', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, cookie } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await sendVerificationEmail(app, email, cookie ? { cookie } : {})

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'EMAIL_ALREADY_VERIFIED' } })
      await app.close()
    })

    it('con sesión y un email que no es el de la sesión responde 400 EMAIL_MISMATCH', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { cookie } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await sendVerificationEmail(app, uniqueEmail(), cookie ? { cookie } : {})

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'EMAIL_MISMATCH' } })
      await app.close()
    })
  })

  describe('Inicio de sesión', () => {
    it('con un usuario verificado responde 200 con el usuario, deja la cookie y guarda la sesión', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, password } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await signIn(app, { email, password })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ user: { email } })
      expect(sessionCookieHeader(response)).toBeTruthy()
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      const sessions = await prisma.session.findMany({ where: { userId: user.id } })
      expect(sessions.length).toBeGreaterThan(0)
      expect(sessions[0]?.ipAddress).toBeTruthy()
      await app.close()
    })

    it('entra aunque el email tenga otras mayúsculas', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, password } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await signIn(app, { email: email.toUpperCase(), password })

      expect(response.statusCode).toBe(200)
      await app.close()
    })

    it('sin verificar y con contraseña correcta responde 403 EMAIL_NOT_VERIFIED, sin cookie, y manda un mail nuevo', async () => {
      const { app, sentMails } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      sentMails.length = 0

      const response = await signIn(app, { email, password: VALID_PASSWORD })

      expect(response.statusCode).toBe(403)
      expect(response.json()).toMatchObject({ error: { code: 'EMAIL_NOT_VERIFIED' } })
      expect(sessionCookieHeader(response)).toBeUndefined()
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      await app.close()
    })

    it('sin verificar y con contraseña incorrecta responde 401 y no manda ningún mail', async () => {
      const { app, sentMails } = await buildAppWithMail()
      const email = uniqueEmail()
      await registerUser(app, { email })
      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      sentMails.length = 0

      const response = await signIn(app, { email, password: 'otra-contraseña-999' })

      expect(response.statusCode).toBe(401)
      expect(response.json()).toMatchObject({ error: { code: 'INVALID_EMAIL_OR_PASSWORD' } })
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })

    it('con contraseña incorrecta responde 401 sin cookie', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email } = await registerAndVerify(app, sentMails, findVerificationToken)

      const response = await signIn(app, { email, password: 'otra-contraseña-999' })

      expect(response.statusCode).toBe(401)
      expect(sessionCookieHeader(response)).toBeUndefined()
      await app.close()
    })

    it('con un email no registrado responde exactamente el mismo status y cuerpo que con la contraseña incorrecta', async () => {
      const { app } = await buildAppWithMail()

      const response = await signIn(app, { email: uniqueEmail(), password: VALID_PASSWORD })

      expect(response.statusCode).toBe(401)
      expect(response.json()).toEqual({
        error: {
          code: 'INVALID_EMAIL_OR_PASSWORD',
          message: AUTH_ERROR_MESSAGES.INVALID_EMAIL_OR_PASSWORD,
        },
      })
      await app.close()
    })

    it('con un email de formato inválido responde 400 INVALID_EMAIL', async () => {
      const { app } = await buildAppWithMail()

      const response = await signIn(app, { email: 'no-es-un-email', password: VALID_PASSWORD })

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'INVALID_EMAIL' } })
      await app.close()
    })

    it('con una contraseña de 129 caracteres responde 400 PASSWORD_TOO_LONG sin revelar si la cuenta existe', async () => {
      const { app } = await buildAppWithMail()
      const password = `${'a'.repeat(127)}12`

      const response = await signIn(app, { email: uniqueEmail(), password })

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'PASSWORD_TOO_LONG' } })
      await app.close()
    })

    it('con la cookie que dejó el login, GET /api/users/me responde 200 con los datos de ese usuario', async () => {
      const { app, sentMails, findVerificationToken } = await buildAppWithMail()
      const { email, password } = await registerAndVerify(app, sentMails, findVerificationToken)
      const loginResponse = await signIn(app, { email, password })
      const cookie = sessionCookieHeader(loginResponse)

      const response = await getMe(app, cookie)

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ email })
      await app.close()
    })
  })

  describe('Contraseñas', () => {
    it('no guarda la contraseña en texto plano: el hash de account verifica contra ella', async () => {
      const { app } = await buildAppWithMail()
      const email = uniqueEmail()
      const { response } = await registerUser(app, { email, password: VALID_PASSWORD })
      const userId = signUpBody(response).user.id

      const account = await prisma.account.findFirstOrThrow({ where: { userId } })

      expect(account.password).not.toBe(VALID_PASSWORD)
      expect(account.password).not.toContain(VALID_PASSWORD)
      await expect(
        verifyPassword({ hash: account.password ?? '', password: VALID_PASSWORD }),
      ).resolves.toBe(true)
      await app.close()
    })

    it('ninguna columna de user ni de account guarda la contraseña en texto plano', async () => {
      const { app } = await buildAppWithMail()
      const email = uniqueEmail()
      const { response } = await registerUser(app, { email, password: VALID_PASSWORD })
      const userId = signUpBody(response).user.id

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
      const account = await prisma.account.findFirstOrThrow({ where: { userId } })

      expect(JSON.stringify(user)).not.toContain(VALID_PASSWORD)
      expect(JSON.stringify(account)).not.toContain(VALID_PASSWORD)
      await app.close()
    })

    it.each(['sign-up', 'verify-email', 'sign-in', 'get-session', 'users/me'] as const)(
      'la respuesta de %s no incluye password ni su hash',
      async (scenario) => {
        const { app, sentMails, findVerificationToken } = await buildAppWithMail()
        const email = uniqueEmail()

        if (scenario === 'sign-up') {
          const { response } = await registerUser(app, { email })
          expect(JSON.stringify(response.json())).not.toMatch(/password/i)
          await app.close()
          return
        }

        const { cookie } = await registerAndVerify(app, sentMails, findVerificationToken, { email })

        if (scenario === 'verify-email') {
          const token = findVerificationToken(email)
          const response = await verifyEmailToken(app, token)
          expect(JSON.stringify(response.json())).not.toMatch(/password/i)
          await app.close()
          return
        }

        if (scenario === 'sign-in') {
          const response = await signIn(app, { email, password: VALID_PASSWORD })
          expect(JSON.stringify(response.json())).not.toMatch(/password/i)
          await app.close()
          return
        }

        if (scenario === 'get-session') {
          const response = await app.inject({
            method: 'GET',
            url: '/api/auth/get-session',
            headers: cookie ? { cookie } : {},
          })
          expect(JSON.stringify(response.json())).not.toMatch(/password/i)
          await app.close()
          return
        }

        const response = await getMe(app, cookie)
        expect(JSON.stringify(response.json())).not.toMatch(/password/i)
        await app.close()
      },
    )
  })

  describe('Errores y límite de intentos', () => {
    it('cada error de la tabla responde con la forma { error: { code, message } }', async () => {
      const { app } = await buildAppWithMail()

      const response = await signUp(app, {
        name: VALID_NAME,
        email: 'no-es-un-email',
        password: '1',
      })

      expect(response.json()).toEqual({
        error: { code: 'VALIDATION_ERROR', message: AUTH_ERROR_MESSAGES.VALIDATION_ERROR },
      })
      await app.close()
    })

    it('el cuarto intento de login en menos de 10 segundos desde la misma IP responde 429 con X-Retry-After; otro x-forwarded-for de la misma conexión no lo esquiva; otra IP todavía puede entrar', async () => {
      const { app } = await buildAppWithMail({
        NODE_ENV: 'production',
        RESEND_API_KEY: 'clave-de-mentira',
        MAIL_FROM: 'Web Gastos <no-reply@localhost>',
        GOOGLE_CLIENT_ID: 'id-de-mentira',
        GOOGLE_CLIENT_SECRET: 'secret-de-mentira',
      })
      const limitedIp = '198.51.100.10'
      const payload = { email: uniqueEmail(), password: VALID_PASSWORD }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const allowedResponse = await app.inject({
          method: 'POST',
          url: '/api/auth/sign-in/email',
          remoteAddress: limitedIp,
          headers: { origin: WEB_ORIGIN },
          payload,
        })
        expect(allowedResponse.statusCode).not.toBe(429)
      }

      const blockedResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/sign-in/email',
        remoteAddress: limitedIp,
        headers: { origin: WEB_ORIGIN },
        payload,
      })
      expect(blockedResponse.statusCode).toBe(429)
      expect(blockedResponse.headers['x-retry-after']).toBeDefined()

      const spoofedForwardedFor = await app.inject({
        method: 'POST',
        url: '/api/auth/sign-in/email',
        remoteAddress: limitedIp,
        headers: { origin: WEB_ORIGIN, 'x-forwarded-for': '1.2.3.4' },
        payload,
      })
      expect(spoofedForwardedFor.statusCode).toBe(429)

      const otherIpResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/sign-in/email',
        remoteAddress: '198.51.100.20',
        headers: { origin: WEB_ORIGIN },
        payload,
      })
      expect(otherIpResponse.statusCode).not.toBe(429)
      await app.close()
    })

    it('el cuarto reenvío en menos de 60 segundos desde la misma IP responde 429', async () => {
      const { app } = await buildAppWithMail({
        NODE_ENV: 'production',
        RESEND_API_KEY: 'clave-de-mentira',
        MAIL_FROM: 'Web Gastos <no-reply@localhost>',
        GOOGLE_CLIENT_ID: 'id-de-mentira',
        GOOGLE_CLIENT_SECRET: 'secret-de-mentira',
      })
      const limitedIp = '198.51.100.30'
      const email = uniqueEmail()

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const allowedResponse = await app.inject({
          method: 'POST',
          url: '/api/auth/send-verification-email',
          remoteAddress: limitedIp,
          headers: { origin: WEB_ORIGIN },
          payload: { email },
        })
        expect(allowedResponse.statusCode).not.toBe(429)
      }

      const blockedResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/send-verification-email',
        remoteAddress: limitedIp,
        headers: { origin: WEB_ORIGIN },
        payload: { email },
      })

      expect(blockedResponse.statusCode).toBe(429)
      await app.close()
    })

    it('fuera de producción, más de 3 intentos de login en 10 segundos no se limitan', async () => {
      const { app } = await buildAppWithMail()
      const sameIp = '198.51.100.40'
      const payload = { email: uniqueEmail(), password: VALID_PASSWORD }

      const responses = []
      for (let attempt = 0; attempt < 5; attempt += 1) {
        responses.push(
          await app.inject({
            method: 'POST',
            url: '/api/auth/sign-in/email',
            remoteAddress: sameIp,
            headers: { origin: WEB_ORIGIN },
            payload,
          }),
        )
      }

      expect(responses.every((response) => response.statusCode !== 429)).toBe(true)
      await app.close()
    })
  })
})
