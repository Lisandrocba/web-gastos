import { describe, expect, it } from 'vitest'

import { buildTestApp } from '../helpers/test-app.ts'

describe('rutas de Better Auth bajo /api/auth', () => {
  it('responde el chequeo de estado de Better Auth', async () => {
    const app = await buildTestApp()

    const response = await app.inject({ method: 'GET', url: '/api/auth/ok' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true })
    await app.close()
  })

  it('reenvía el body de los POST a Better Auth', async () => {
    const app = await buildTestApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/email',
      headers: { origin: 'http://localhost:5173' },
      payload: { email: 'no-es-un-email', password: '123' },
    })

    expect(response.statusCode).toBe(400)
    await app.close()
  })
})
