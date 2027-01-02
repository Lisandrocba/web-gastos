import { USER_NAME_MAX_LENGTH } from '@web-gastos/shared'
import { describe, expect, it } from 'vitest'

import { buildSocialProviders, googleUserName } from '../../modules/auth/google-provider.ts'
import { buildTestEnv } from '../helpers/test-app.ts'

describe('googleUserName', () => {
  it('recorta los espacios de adelante y atrás', () => {
    const name = googleUserName({ name: '  Ana Pérez  ', email: 'ana.perez@example.com' })

    expect(name).toBe('Ana Pérez')
  })

  it(`corta un nombre largo a los primeros ${USER_NAME_MAX_LENGTH} caracteres`, () => {
    const name = googleUserName({ name: 'a'.repeat(150), email: 'ana.perez@example.com' })

    expect(name).toBe('a'.repeat(USER_NAME_MAX_LENGTH))
  })

  it('usa la parte del email anterior a la @ si Google no manda nombre', () => {
    const name = googleUserName({ name: '', email: 'ana.perez@example.com' })

    expect(name).toBe('ana.perez')
  })

  it('usa la parte del email anterior a la @ si el nombre queda vacío después de recortar', () => {
    const name = googleUserName({ name: '   ', email: 'ana.perez@example.com' })

    expect(name).toBe('ana.perez')
  })
})

describe('buildSocialProviders', () => {
  it('no arma ningún proveedor sin GOOGLE_CLIENT_ID', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_SECRET: 'secret' })

    expect(buildSocialProviders(env)).toEqual({})
  })

  it('no arma ningún proveedor sin GOOGLE_CLIENT_SECRET', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id' })

    expect(buildSocialProviders(env)).toEqual({})
  })

  it('con las dos credenciales arma el proveedor google con el selector de cuenta, verificación obligatoria y sin idToken', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' })

    const providers = buildSocialProviders(env)

    expect(providers).toMatchObject({
      google: {
        clientId: 'id',
        clientSecret: 'secret',
        prompt: 'select_account',
        requireEmailVerification: true,
        disableIdTokenSignIn: true,
      },
    })
  })

  it('mapProfileToUser arma el nombre con googleUserName', () => {
    const env = buildTestEnv({ GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' })
    const providers = buildSocialProviders(env) as {
      google: { mapProfileToUser: (profile: { name: string; email: string }) => { name: string } }
    }

    const result = providers.google.mapProfileToUser({ name: '  Ana  ', email: 'ana@example.com' })

    expect(result).toEqual({ name: 'Ana' })
  })
})
