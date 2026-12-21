import { describe, expect, it, vi } from 'vitest'

import { createAuth, getSessionUser } from '../../modules/auth/auth.service.ts'
import type { Auth } from '../../modules/auth/auth.types.ts'
import { buildTestEnv, createFakePrisma } from '../helpers/test-app.ts'

describe('createAuth', () => {
  it('no configura Google si faltan sus credenciales', () => {
    const auth = createAuth({ prisma: createFakePrisma().prisma, env: buildTestEnv() })

    expect(auth.options.emailAndPassword.enabled).toBe(true)
    expect(auth.options.socialProviders).toEqual({})
  })

  it('no configura Google si solo está el client id', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env })

    expect(auth.options.socialProviders).toEqual({})
  })

  it('configura Google cuando están el client id y el secret', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' })

    const auth = createAuth({ prisma: createFakePrisma().prisma, env })

    expect(auth.options.socialProviders).toEqual({
      google: { clientId: 'id', clientSecret: 'secret' },
    })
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
