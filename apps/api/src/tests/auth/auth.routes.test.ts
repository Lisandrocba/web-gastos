import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildTestApp, buildTestEnv } from '../helpers/test-app.ts'

describe('rutas de Better Auth bajo /api/auth', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
  })

  afterEach(async () => {
    await app.close()
  })

  it('responde el chequeo de estado de Better Auth', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/auth/ok' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
  })

  it('reenvía el body de los POST a Better Auth', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { email: 'no-es-un-email', password: '123' },
    })

    expect(response.statusCode).toBe(400)
  })

  it('el 400 de sign-in/email con email inválido sale con la forma { error: { code, message } }', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { email: 'no-es-un-email', password: '12345678' },
    })

    expect(response.json()).toEqual({
      error: { code: 'INVALID_EMAIL', message: 'El email no es válido' },
    })
  })

  it('un 5xx de Better Auth responde 500 INTERNAL_SERVER_ERROR sin exponer el detalle original', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(JSON.stringify({ code: 'PRISMA_ERROR', message: 'detalle interno sensible' }), {
        status: 500,
      }),
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { email: 'ana@example.com', password: '12345678' },
    })

    expect(response.statusCode).toBe(500)
    const body = response.json<{ error: { code: string; message: string } }>()
    expect(body).toEqual({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Ocurrió un error inesperado' },
    })
    expect(body.error.message).not.toContain('sensible')
  })

  it('un cuerpo de error que no es JSON válido no rompe: responde igual con la forma traducida', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response('no es json', { status: 400, headers: { 'content-type': 'text/plain' } }),
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { name: 'Ana', email: 'ana@example.com', password: '12345678' },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({
      error: { code: 'BAD_REQUEST', message: 'La solicitud no es válida' },
    })
  })

  it('un 429 envuelto conserva la cabecera X-Retry-After', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(JSON.stringify({ message: 'Too many requests' }), {
        status: 429,
        headers: { 'X-Retry-After': '7' },
      }),
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { email: 'ana@example.com', password: '12345678' },
    })

    expect(response.statusCode).toBe(429)
    expect(response.headers['x-retry-after']).toBe('7')
    expect(response.json()).toEqual({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Hiciste demasiados intentos. Esperá unos segundos y probá de nuevo',
      },
    })
  })

  it('sin credenciales de Google, sign-in/social con provider "google" responde 404 PROVIDER_NOT_FOUND', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/social',
      headers: { origin: 'http://localhost:5173' },
      payload: { provider: 'google' },
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({
      error: {
        code: 'PROVIDER_NOT_FOUND',
        message: 'El inicio de sesión con ese proveedor no está disponible',
      },
    })
  })

  it.each(['github', 'no-existe'])(
    'con Google configurado, sign-in/social con provider "%s" responde igual 404 PROVIDER_NOT_FOUND',
    async (provider) => {
      const appWithGoogle = await buildTestApp({
        env: buildTestEnv({
          GOOGLE_CLIENT_ID: 'id-de-mentira',
          GOOGLE_CLIENT_SECRET: 'secret-de-mentira',
        }),
      })

      const response = await appWithGoogle.inject({
        method: 'POST',
        url: '/api/auth/sign-in/social',
        headers: { origin: 'http://localhost:5173' },
        payload: { provider },
      })

      expect(response.statusCode).toBe(404)
      expect(response.json()).toMatchObject({ error: { code: 'PROVIDER_NOT_FOUND' } })
      await appWithGoogle.close()
    },
  )

  it.each([{}, { provider: 123 }])(
    'sin provider o con un provider que no es texto, sign-in/social responde 400 VALIDATION_ERROR',
    async (payload) => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/sign-in/social',
        headers: { origin: 'http://localhost:5173' },
        payload,
      })

      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
    },
  )

  it('con Google configurado, sign-in/social con idToken responde 404 ID_TOKEN_NOT_SUPPORTED, sin cookie de sesión', async () => {
    const appWithGoogle = await buildTestApp({
      env: buildTestEnv({
        GOOGLE_CLIENT_ID: 'id-de-mentira',
        GOOGLE_CLIENT_SECRET: 'secret-de-mentira',
      }),
    })

    const response = await appWithGoogle.inject({
      method: 'POST',
      url: '/api/auth/sign-in/social',
      headers: { origin: 'http://localhost:5173' },
      payload: { provider: 'google', idToken: { token: 'id-token-de-mentira' } },
    })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({
      error: {
        code: 'ID_TOKEN_NOT_SUPPORTED',
        message: 'Esta forma de iniciar sesión no está disponible',
      },
    })
    expect(response.cookies).toHaveLength(0)
    await appWithGoogle.close()
  })

  it('callback de Google: si Better Auth responde ≥ 400 (error inesperado), redirige a la página de error sin exponer el detalle', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(
        JSON.stringify({ code: 'INTERNAL_SERVER_ERROR', message: 'detalle interno sensible' }),
        { status: 500 },
      ),
    )

    const response = await app.inject({
      method: 'GET',
      url: '/api/auth/callback/google?state=x&code=y',
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(
      'http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED',
    )
    expect(response.body).not.toContain('sensible')
  })

  it('callback de Google: traduce el error y saca error_description del Location que arma Better Auth', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location:
            'http://localhost:5173/login?error=account_not_linked&error_description=Ya%20tenes%20cuenta',
        },
      }),
    )

    const response = await app.inject({
      method: 'GET',
      url: '/api/auth/callback/google?state=x&code=y',
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('http://localhost:5173/login?error=ACCOUNT_NOT_LINKED')
  })

  it('callback de Google: en éxito copia Location y la cookie de sesión sin cambios', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          location: 'http://localhost:5173/espacios',
          'set-cookie': 'better-auth.session_token=abc; Path=/; HttpOnly',
        },
      }),
    )

    const response = await app.inject({
      method: 'GET',
      url: '/api/auth/callback/google?state=x&code=y',
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('http://localhost:5173/espacios')
    expect(response.cookies.some((cookie) => cookie.name === 'better-auth.session_token')).toBe(
      true,
    )
  })

  it('un 302 de una ruta que no es el callback de Google no reescribe el Location', async () => {
    vi.spyOn(app.auth, 'handler').mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: 'http://localhost:5173/x?error=access_denied' },
      }),
    )

    const response = await app.inject({ method: 'GET', url: '/api/auth/get-session' })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('http://localhost:5173/x?error=access_denied')
  })

  it('Better Auth recibe x-forwarded-for con la IP real de la conexión, aunque el cliente mande otra', async () => {
    const handlerSpy = vi
      .spyOn(app.auth, 'handler')
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))

    await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      remoteAddress: '203.0.113.9',
      headers: {
        origin: 'http://localhost:5173',
        'x-forwarded-for': '1.2.3.4',
      },
      payload: { email: 'ana@example.com', password: '12345678' },
    })

    expect(handlerSpy).toHaveBeenCalledTimes(1)
    const requestSentToBetterAuth = handlerSpy.mock.calls[0]![0]
    expect(requestSentToBetterAuth.headers.get('x-forwarded-for')).toBe('203.0.113.9')
  })
})
