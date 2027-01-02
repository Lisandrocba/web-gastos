import { describe, expect, it, vi } from 'vitest'

import { sessionSecurity } from '../../config/openapi.config.ts'
import { AUTH_TAG, buildAuthOpenApiDocs } from '../../modules/auth/auth.openapi.ts'
import type { Auth } from '../../modules/auth/auth.types.ts'

function fakeAuthWithSchema(schema: unknown) {
  return { api: { generateOpenAPISchema: vi.fn().mockResolvedValue(schema) } } as unknown as Auth
}

describe('buildAuthOpenApiDocs', () => {
  it('deja solo los endpoints elegidos, con la ruta completa, el tag auth y la sesión', async () => {
    const auth = fakeAuthWithSchema({
      paths: {
        '/get-session': { get: { tags: ['Default'], responses: {} } },
        '/delete-user': { post: { tags: ['Default'], responses: {} } },
      },
      components: { schemas: {} },
    })

    const { paths } = await buildAuthOpenApiDocs(auth)

    // La vuelta de Google (callback/google) se suma a mano: Better Auth no la genera.
    expect(Object.keys(paths)).toEqual(['/api/auth/get-session', '/api/auth/callback/google'])
    expect(paths['/api/auth/get-session']?.get).toMatchObject({
      tags: [AUTH_TAG],
      security: sessionSecurity,
    })
    expect(paths['/api/auth/callback/google']?.get).toMatchObject({ tags: [AUTH_TAG] })
  })

  it('copia los schemas de Better Auth y descarta las referencias', async () => {
    const user = { type: 'object', properties: { id: { type: 'string' } } }
    const auth = fakeAuthWithSchema({
      paths: {},
      components: { schemas: { User: user, Alias: { $ref: '#/components/schemas/User' } } },
    })

    const { schemas } = await buildAuthOpenApiDocs(auth)

    expect(schemas).toEqual({ User: user })
  })
})
