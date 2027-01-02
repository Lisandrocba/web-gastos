import { randomUUID } from 'node:crypto'

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { PrismaClient } from '../../config/database.ts'
import type { Env } from '../../config/env.ts'
import {
  buildUnsignedIdToken,
  FAKE_GOOGLE_ACCESS_TOKEN,
  finishGoogleSignIn,
  startGoogleSignIn,
  stubGoogleTokenEndpoint,
} from '../helpers/fake-google.ts'
import { createFakeMailSender } from '../helpers/fake-mail-sender.ts'
import { buildTestApp, buildTestEnv } from '../helpers/test-app.ts'
import { createTestPrisma } from '../helpers/test-database.ts'

const WEB_ORIGIN = 'http://localhost:5173'
const VALID_PASSWORD = 'secreta-123'
const SESSION_COOKIE_NAME = 'better-auth.session_token'
const FAKE_CODE = 'codigo-falso'

type TestApp = Awaited<ReturnType<typeof buildTestApp>>
type InjectResponse = Awaited<ReturnType<TestApp['inject']>>

/**
 * Flujo completo de inicio de sesión con Google (LIS-17) contra la base real: pedido inicial,
 * cuenta nueva, vinculación, email sin verificar y errores de la vuelta (ver specs/auth.md,
 * "Inicio de sesión con Google"). Cada test usa un email único, guarda los `id` y `state` que
 * crea, y el `afterEach` los borra (la cascada de la migración se lleva `account` y `session`).
 */
describe('auth: inicio de sesión con Google (integración)', () => {
  let prisma: PrismaClient
  let createdUserIds: string[] = []
  let createdStates: string[] = []

  beforeAll(async () => {
    prisma = await createTestPrisma()
  })

  afterEach(async () => {
    vi.restoreAllMocks()

    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } })
      createdUserIds = []
    }
    if (createdStates.length > 0) {
      await prisma.verification.deleteMany({
        where: { identifier: { in: createdStates.map((state) => `auth-state:${state}`) } },
      })
      createdStates = []
    }
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  function uniqueEmail(): string {
    return `ana-${randomUUID()}@example.com`
  }

  // Google identifica la cuenta por su `sub` (id en Google), no por el email (ver specs/auth.md,
  // "La cuenta de Google se identifica por su id en Google"). Este cache le da a cada email de
  // los tests un `sub` fijo, para que dos entradas con el mismo email simulen la misma cuenta de
  // Google en vez de dos cuentas distintas.
  const googleSubByEmail = new Map<string, string>()
  function googleSubFor(email: string): string {
    const existing = googleSubByEmail.get(email)
    if (existing) return existing

    const sub = randomUUID()
    googleSubByEmail.set(email, sub)
    return sub
  }

  async function buildGoogleApp(envOverrides: Partial<Record<keyof Env, string>> = {}) {
    const fake = createFakeMailSender()
    const app = await buildTestApp({
      prisma,
      mailSender: fake.mailSender,
      env: buildTestEnv({
        GOOGLE_CLIENT_ID: 'google-client-id-de-test',
        GOOGLE_CLIENT_SECRET: 'google-secret-de-test',
        ...envOverrides,
      }),
    })
    return { app, ...fake }
  }

  function sessionCookieHeader(response: InjectResponse): string | undefined {
    const cookie = response.cookies.find((item) => item.name === SESSION_COOKIE_NAME)
    return cookie ? `${cookie.name}=${cookie.value}` : undefined
  }

  function signIn(app: TestApp, payload: Record<string, unknown>) {
    return app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: WEB_ORIGIN },
      payload,
    })
  }

  function signUp(app: TestApp, payload: Record<string, unknown>) {
    return app.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      headers: { origin: WEB_ORIGIN },
      payload,
    })
  }

  function verifyEmailToken(app: TestApp, token: string) {
    return app.inject({
      method: 'GET',
      url: `/api/auth/verify-email?token=${encodeURIComponent(token)}`,
    })
  }

  /** Registra una cuenta con email y contraseña y la verifica con el token del mail. */
  async function registerAndVerifyPasswordAccount(
    app: TestApp,
    sentMails: ReturnType<typeof createFakeMailSender>['sentMails'],
    findVerificationToken: ReturnType<typeof createFakeMailSender>['findVerificationToken'],
    overrides: Partial<{ name: string; email: string; password: string }> = {},
  ) {
    const email = overrides.email ?? uniqueEmail()
    const password = overrides.password ?? VALID_PASSWORD
    const signUpResponse = await signUp(app, { name: overrides.name ?? 'Ana', email, password })
    const userId = signUpResponse.json<{ user: { id: string } }>().user.id
    createdUserIds.push(userId)

    await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
    const token = findVerificationToken(email)
    await verifyEmailToken(app, token)

    return { email, password, userId }
  }

  /**
   * Arranca el flujo, lo completa con el endpoint de tokens de Google simulado y devuelve la
   * respuesta del callback. `query` permite mandar parámetros extra (ej. `newUserCallbackURL`) al
   * pedido inicial a través de `body`.
   */
  async function signInWithGoogle(
    app: TestApp,
    options: {
      email: string
      emailVerified?: boolean
      name?: string | null
      picture?: string | null
      /** Id de la cuenta de Google (`sub`). Por defecto, uno fijo por `email` (`googleSubFor`),
       * para que dos entradas con el mismo email simulen la misma cuenta de Google. */
      sub?: string
      body?: Record<string, unknown>
    },
  ) {
    const idToken = buildUnsignedIdToken({
      email: options.email,
      emailVerified: options.emailVerified,
      name: options.name,
      picture: options.picture,
      sub: options.sub ?? googleSubFor(options.email),
    })
    stubGoogleTokenEndpoint(idToken)

    const start = await startGoogleSignIn(app, options.body)
    createdStates.push(start.state)

    const response = await finishGoogleSignIn(app, {
      query: { code: FAKE_CODE, state: start.state },
      cookie: start.stateCookieHeader,
    })

    return { start, response }
  }

  describe('Pedido inicial', () => {
    it('responde 200 con la url de Google (client_id, redirect_uri, scopes, prompt, state) y deja la cookie del flujo', async () => {
      const { app } = await buildGoogleApp()

      const { response, url, state, stateCookieHeader } = await startGoogleSignIn(app)
      createdStates.push(state)

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ redirect: true })
      const parsedUrl = new URL(url)
      expect(parsedUrl.hostname).toBe('accounts.google.com')
      expect(parsedUrl.searchParams.get('client_id')).toBe('google-client-id-de-test')
      expect(parsedUrl.searchParams.get('redirect_uri')).toBe(
        'http://localhost:3000/api/auth/callback/google',
      )
      const scopes = parsedUrl.searchParams.get('scope')?.split(' ') ?? []
      expect(scopes.sort()).toEqual(['email', 'openid', 'profile'])
      expect(parsedUrl.searchParams.get('prompt')).toBe('select_account')
      expect(state).toBeTruthy()
      expect(stateCookieHeader).toBeTruthy()
      const cookie = response.cookies.find((item) => item.name === 'better-auth.state')
      expect(cookie).toMatchObject({ httpOnly: true })
      const verification = await prisma.verification.findFirst({
        where: { identifier: `auth-state:${state}` },
      })
      expect(verification).not.toBeNull()
      await app.close()
    })
  })

  describe('Cuenta nueva', () => {
    it('con Google verificado crea la cuenta verificada, con sesión, con nombre y foto, y no manda mail', async () => {
      const { app, sentMails } = await buildGoogleApp()
      const email = `Ana-${randomUUID()}@Example.com`

      const { response } = await signInWithGoogle(app, {
        email,
        emailVerified: true,
        name: 'Ana Pérez',
        picture: 'https://google.example/foto.jpg',
      })

      expect(response.statusCode).toBe(302)
      // Sin callbackURL, el redirect va a {WEB_ORIGIN}/ (criterio "sin callbackURL").
      expect(response.headers.location).toBe('http://localhost:5173/')
      expect(response.headers['content-type']).not.toMatch(/application\/json/)
      expect(sessionCookieHeader(response)).toBeTruthy()
      const user = await prisma.user.findUniqueOrThrow({ where: { email: email.toLowerCase() } })
      createdUserIds.push(user.id)
      expect(user.emailVerified).toBe(true)
      expect(user.name).toBe('Ana Pérez')
      expect(user.image).toBe('https://google.example/foto.jpg')
      const accounts = await prisma.account.findMany({ where: { userId: user.id } })
      expect(accounts).toHaveLength(1)
      expect(accounts[0]).toMatchObject({ providerId: 'google' })
      expect(accounts[0]?.password).toBeNull()
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })

    it('con la cookie de la cuenta nueva, GET /api/users/me responde con id, name, email e image (la foto de Google)', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()

      const { response } = await signInWithGoogle(app, {
        email,
        emailVerified: true,
        name: 'Ana',
        picture: 'https://google.example/foto.jpg',
      })
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)

      const meResponse = await app.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: { cookie: sessionCookieHeader(response) ?? '' },
      })

      expect(meResponse.statusCode).toBe(200)
      expect(meResponse.json()).toEqual({
        id: user.id,
        name: 'Ana',
        email,
        image: 'https://google.example/foto.jpg',
      })
      await app.close()
    })

    it('con newUserCallbackURL, la cuenta nueva redirige ahí y no a callbackURL', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()

      const { response } = await signInWithGoogle(app, {
        email,
        emailVerified: true,
        body: {
          callbackURL: 'http://localhost:5173/espacios',
          newUserCallbackURL: 'http://localhost:5173/bienvenida',
        },
      })

      expect(response.headers.location).toBe('http://localhost:5173/bienvenida')
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      await app.close()
    })

    it.each([
      ['  Ana Pérez  ', 'Ana Pérez'],
      ['a'.repeat(150), 'a'.repeat(100)],
      [undefined, 'ana.perez'],
    ])('el nombre de Google %s queda "%s"', async (googleName, expectedName) => {
      const { app } = await buildGoogleApp()
      // Dominio único para no colisionar entre corridas; la parte local queda "ana.perez" para
      // poder verificar el fallback al email cuando Google no manda nombre.
      const email = `ana.perez@example-${randomUUID()}.com`

      const { response } = await signInWithGoogle(app, {
        email,
        emailVerified: true,
        name: googleName,
      })

      expect(response.statusCode).toBe(302)
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      expect(user.name).toBe(expectedName)
      await app.close()
    })

    it('el access token guardado en account.google queda cifrado: distinto del que mandó Google', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()

      await signInWithGoogle(app, { email, emailVerified: true })

      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      const account = await prisma.account.findFirstOrThrow({
        where: { userId: user.id, providerId: 'google' },
      })
      expect(account.accessToken).toBeTruthy()
      expect(account.accessToken).not.toBe(FAKE_GOOGLE_ACCESS_TOKEN)
      await app.close()
    })

    it('una cuenta creada con Google no puede entrar con sign-in/email: responde 401 INVALID_EMAIL_OR_PASSWORD', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      await signInWithGoogle(app, { email, emailVerified: true })
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)

      const response = await signIn(app, { email, password: 'cualquier-contraseña-1' })

      expect(response.statusCode).toBe(401)
      expect(response.json()).toMatchObject({ error: { code: 'INVALID_EMAIL_OR_PASSWORD' } })
      await app.close()
    })

    it('una cuenta creada con Google + sign-up/email con el mismo email responde 200 genérico, sin crear otro usuario ni fila credential, y sin mail', async () => {
      const { app, sentMails } = await buildGoogleApp()
      const email = uniqueEmail()
      await signInWithGoogle(app, { email, emailVerified: true })
      const existing = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(existing.id)

      const response = await signUp(app, {
        name: 'Otro Nombre',
        email,
        password: 'otra-contraseña-1',
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({ token: null })
      const users = await prisma.user.findMany({ where: { email } })
      expect(users).toHaveLength(1)
      const credentialAccounts = await prisma.account.findMany({
        where: { userId: existing.id, providerId: 'credential' },
      })
      expect(credentialAccounts).toHaveLength(0)
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(sentMails).toHaveLength(0)
      await app.close()
    })
  })

  describe('Cuenta existente', () => {
    it('vincula Google a una cuenta verificada con el email en otras mayúsculas: mismo id, conserva nombre/foto, y queda con las dos formas de entrar', async () => {
      const { app, sentMails, findVerificationToken } = await buildGoogleApp()
      const { email, password, userId } = await registerAndVerifyPasswordAccount(
        app,
        sentMails,
        findVerificationToken,
        { name: 'Ana Original' },
      )
      const beforeUser = await prisma.user.findUniqueOrThrow({ where: { id: userId } })

      const { response } = await signInWithGoogle(app, {
        email: email.toUpperCase(),
        emailVerified: true,
        name: 'Nombre De Google',
        picture: 'https://google.example/otra-foto.jpg',
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe('http://localhost:5173/')
      expect(sessionCookieHeader(response)).toBeTruthy()
      const users = await prisma.user.findMany({ where: { email } })
      expect(users).toHaveLength(1)
      expect(users[0]?.id).toBe(userId)
      expect(users[0]?.name).toBe(beforeUser.name)
      expect(users[0]?.image).toBe(beforeUser.image)
      const accounts = await prisma.account.findMany({ where: { userId } })
      expect(accounts.map((account) => account.providerId).sort()).toEqual(['credential', 'google'])

      const loginResponse = await signIn(app, { email, password })
      expect(loginResponse.statusCode).toBe(200)
      await app.close()
    })

    it('con Google ya vinculado, una segunda entrada crea una sesión nueva sin duplicar usuario ni account', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      await signInWithGoogle(app, { email, emailVerified: true })
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      const sessionsBefore = await prisma.session.count({ where: { userId: user.id } })

      const { response } = await signInWithGoogle(app, { email, emailVerified: true })

      expect(response.statusCode).toBe(302)
      expect(sessionCookieHeader(response)).toBeTruthy()
      const accounts = await prisma.account.findMany({ where: { userId: user.id } })
      expect(accounts).toHaveLength(1)
      const sessionsAfter = await prisma.session.count({ where: { userId: user.id } })
      expect(sessionsAfter).toBe(sessionsBefore + 1)
      await app.close()
    })

    it('una cuenta con contraseña sin verificar no se vincula con Google: ACCOUNT_NOT_LINKED, sin cookie, sigue sin verificar y con su contraseña', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      const signUpResponse = await signUp(app, { name: 'Ana', email, password: VALID_PASSWORD })
      const userId = signUpResponse.json<{ user: { id: string } }>().user.id
      createdUserIds.push(userId)

      const { response } = await signInWithGoogle(app, { email, emailVerified: true })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe('http://localhost:5173/login?error=ACCOUNT_NOT_LINKED')
      expect(sessionCookieHeader(response)).toBeUndefined()
      const accounts = await prisma.account.findMany({ where: { userId } })
      expect(accounts.map((account) => account.providerId)).toEqual(['credential'])
      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
      expect(user.emailVerified).toBe(false)
      // La contraseña sigue verificando: con datos correctos y cuenta sin verificar, el login
      // reenvía el mail (decisión LIS-17 "no se vincula una cuenta sin verificar").
      const loginResponse = await signIn(app, { email, password: VALID_PASSWORD })
      expect(loginResponse.statusCode).toBe(403)
      expect(loginResponse.json()).toMatchObject({ error: { code: 'EMAIL_NOT_VERIFIED' } })
      await app.close()
    })

    it('una cuenta verificada no se vincula si Google informa el email sin verificar: ACCOUNT_NOT_LINKED, sin cookie', async () => {
      const { app, sentMails, findVerificationToken } = await buildGoogleApp()
      const { email, userId } = await registerAndVerifyPasswordAccount(
        app,
        sentMails,
        findVerificationToken,
      )

      const { response } = await signInWithGoogle(app, { email, emailVerified: false })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe('http://localhost:5173/login?error=ACCOUNT_NOT_LINKED')
      expect(sessionCookieHeader(response)).toBeUndefined()
      const accounts = await prisma.account.findMany({ where: { userId } })
      expect(accounts.map((account) => account.providerId)).toEqual(['credential'])
      await app.close()
    })

    it('un email nuevo con Google sin verificar crea la cuenta sin verificar, manda el mail, y el token del mail la verifica e inicia sesión', async () => {
      const { app, sentMails, findVerificationToken } = await buildGoogleApp()
      const email = uniqueEmail()

      const { response } = await signInWithGoogle(app, { email, emailVerified: false })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe('http://localhost:5173/login?error=EMAIL_NOT_VERIFIED')
      expect(sessionCookieHeader(response)).toBeUndefined()
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      expect(user.emailVerified).toBe(false)
      const accounts = await prisma.account.findMany({ where: { userId: user.id } })
      expect(accounts.map((account) => account.providerId)).toEqual(['google'])

      await vi.waitFor(() => expect(sentMails.some((mail) => mail.to === email)).toBe(true))
      const token = findVerificationToken(email)
      const verifyResponse = await verifyEmailToken(app, token)
      expect(verifyResponse.statusCode).toBe(200)
      expect(verifyResponse.cookies.some((cookie) => cookie.name === SESSION_COOKIE_NAME)).toBe(
        true,
      )
      const verifiedUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } })
      expect(verifiedUser.emailVerified).toBe(true)
      await app.close()
    })
  })

  describe('Errores de la vuelta', () => {
    it('si la persona cancela en Google (error=access_denied), redirige a errorCallbackURL con GOOGLE_SIGN_IN_CANCELLED, conserva sus parámetros, saca error_description y no crea usuario', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      const start = await startGoogleSignIn(app, {
        errorCallbackURL: 'http://localhost:5173/login?desde=x',
      })
      createdStates.push(start.state)

      const response = await finishGoogleSignIn(app, {
        query: {
          error: 'access_denied',
          error_description: 'El usuario canceló',
          state: start.state,
        },
        cookie: start.stateCookieHeader,
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(
        'http://localhost:5173/login?desde=x&error=GOOGLE_SIGN_IN_CANCELLED',
      )
      expect(response.headers['content-type']).not.toMatch(/application\/json/)
      expect(sessionCookieHeader(response)).toBeUndefined()
      await expect(prisma.user.findUnique({ where: { email } })).resolves.toBeNull()
      await app.close()
    })

    it('sin la cookie del flujo, redirige a la página de error con GOOGLE_SIGN_IN_FAILED y no crea usuario ni sesión', async () => {
      const { app } = await buildGoogleApp()
      const start = await startGoogleSignIn(app)
      createdStates.push(start.state)

      const response = await finishGoogleSignIn(app, {
        query: { code: FAKE_CODE, state: start.state },
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(
        'http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED',
      )
      expect(sessionCookieHeader(response)).toBeUndefined()
      await app.close()
    })

    it.each([
      ['sin state', {}],
      ['con un state que la API no generó', { state: 'state-que-la-api-no-genero' }],
    ])(
      'una vuelta %s responde GOOGLE_SIGN_IN_FAILED en la página de error por defecto',
      async (_label, extraQuery) => {
        const { app } = await buildGoogleApp()

        const response = await finishGoogleSignIn(app, {
          query: { code: FAKE_CODE, ...extraQuery },
        })

        expect(response.statusCode).toBe(302)
        expect(response.headers.location).toBe(
          'http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED',
        )
        await app.close()
      },
    )

    it('una vuelta repetida con el mismo state y cookie no crea otra sesión: responde GOOGLE_SIGN_IN_FAILED', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      const idToken = buildUnsignedIdToken({ email, emailVerified: true })
      stubGoogleTokenEndpoint(idToken)
      const start = await startGoogleSignIn(app)
      createdStates.push(start.state)

      const firstResponse = await finishGoogleSignIn(app, {
        query: { code: FAKE_CODE, state: start.state },
        cookie: start.stateCookieHeader,
      })
      const user = await prisma.user.findUniqueOrThrow({ where: { email } })
      createdUserIds.push(user.id)
      const sessionsAfterFirst = await prisma.session.count({ where: { userId: user.id } })

      const secondResponse = await finishGoogleSignIn(app, {
        query: { code: FAKE_CODE, state: start.state },
        cookie: start.stateCookieHeader,
      })

      expect(firstResponse.statusCode).toBe(302)
      expect(secondResponse.statusCode).toBe(302)
      expect(secondResponse.headers.location).toBe(
        'http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED',
      )
      const sessionsAfterSecond = await prisma.session.count({ where: { userId: user.id } })
      expect(sessionsAfterSecond).toBe(sessionsAfterFirst)
      await app.close()
    })

    it('si Google rechaza el código (el endpoint de tokens responde error), redirige con GOOGLE_SIGN_IN_FAILED', async () => {
      const { app } = await buildGoogleApp()
      const idToken = buildUnsignedIdToken({ email: uniqueEmail(), emailVerified: true })
      stubGoogleTokenEndpoint(idToken, { failing: true })
      const start = await startGoogleSignIn(app)
      createdStates.push(start.state)

      const response = await finishGoogleSignIn(app, {
        query: { code: FAKE_CODE, state: start.state },
        cookie: start.stateCookieHeader,
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(
        'http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED',
      )
      await app.close()
    })

    it('un error inesperado al crear el usuario (falla la base de datos) no termina en JSON ni expone el detalle', async () => {
      const { app } = await buildGoogleApp()
      const email = uniqueEmail()
      const idToken = buildUnsignedIdToken({ email, emailVerified: true })
      stubGoogleTokenEndpoint(idToken)
      vi.spyOn(prisma.user, 'create').mockRejectedValueOnce(new Error('la base se cayó'))
      const start = await startGoogleSignIn(app)
      createdStates.push(start.state)

      const response = await finishGoogleSignIn(app, {
        query: { code: FAKE_CODE, state: start.state },
        cookie: start.stateCookieHeader,
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers['content-type']).not.toMatch(/application\/json/)
      expect(response.body).not.toContain('la base se cayó')
      await expect(prisma.user.findUnique({ where: { email } })).resolves.toBeNull()
      await app.close()
    })
  })

  describe('Límite de intentos', () => {
    it('el cuarto POST sign-in/social en menos de 10 segundos desde la misma IP responde 429', async () => {
      const { app } = await buildGoogleApp({
        NODE_ENV: 'production',
        RESEND_API_KEY: 'clave-de-mentira',
        MAIL_FROM: 'Web Gastos <no-reply@localhost>',
      })
      const limitedIp = '198.51.100.60'

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const allowedResponse = await app.inject({
          method: 'POST',
          url: '/api/auth/sign-in/social',
          remoteAddress: limitedIp,
          headers: { origin: WEB_ORIGIN },
          payload: { provider: 'google' },
        })
        expect(allowedResponse.statusCode).not.toBe(429)
        const { url } = allowedResponse.json<{ url: string }>()
        const state = new URL(url).searchParams.get('state')
        if (state) createdStates.push(state)
      }

      const blockedResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/sign-in/social',
        remoteAddress: limitedIp,
        headers: { origin: WEB_ORIGIN },
        payload: { provider: 'google' },
      })

      expect(blockedResponse.statusCode).toBe(429)
      expect(blockedResponse.headers['x-retry-after']).toBeDefined()
      await app.close()
    })
  })
})
