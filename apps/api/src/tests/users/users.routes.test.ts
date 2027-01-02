import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildTestApp } from '../helpers/test-app.ts'

describe('GET /api/users/me', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
  })

  afterEach(async () => {
    await app.close()
  })

  it('responde 401 UNAUTHORIZED sin sesión', async () => {
    vi.spyOn(app.auth.api, 'getSession').mockResolvedValue(null)

    const response = await app.inject({ method: 'GET', url: '/api/users/me' })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Tenés que iniciar sesión' },
    })
  })

  it('responde 200 con exactamente id, name, email e image, sin otros campos de la sesión', async () => {
    vi.spyOn(app.auth.api, 'getSession').mockResolvedValue({
      session: {},
      user: {
        id: 'user-1',
        name: 'Ana Pérez',
        email: 'ana@example.com',
        image: 'https://example.com/foto.png',
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        password: 'no-debería-viajar-nunca',
      },
    } as never)

    const response = await app.inject({ method: 'GET', url: '/api/users/me' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      id: 'user-1',
      name: 'Ana Pérez',
      email: 'ana@example.com',
      image: 'https://example.com/foto.png',
    })
  })

  it('responde image: null cuando el usuario no tiene foto', async () => {
    vi.spyOn(app.auth.api, 'getSession').mockResolvedValue({
      session: {},
      user: { id: 'user-1', name: 'Ana', email: 'ana@example.com', image: null },
    } as never)

    const response = await app.inject({ method: 'GET', url: '/api/users/me' })

    expect(response.json()).toMatchObject({ image: null })
  })
})
