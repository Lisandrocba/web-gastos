import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { requireSession } from '../../hooks/require-session.hook.ts'
import { buildTestApp } from '../helpers/test-app.ts'

describe('requireSession', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
    app.get('/privada', { preHandler: requireSession }, (request) => ({ userId: request.user?.id }))
  })

  afterEach(async () => {
    await app.close()
  })

  it('responde 401 si no hay sesión', async () => {
    vi.spyOn(app.auth.api, 'getSession').mockResolvedValue(null)

    const response = await app.inject({ method: 'GET', url: '/privada' })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toMatchObject({ error: { code: 'UNAUTHORIZED' } })
  })

  it('deja pasar y carga request.user si hay sesión', async () => {
    vi.spyOn(app.auth.api, 'getSession').mockResolvedValue({
      user: { id: 'user-1' },
      session: {},
    } as never)

    const response = await app.inject({ method: 'GET', url: '/privada' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ userId: 'user-1' })
  })
})
