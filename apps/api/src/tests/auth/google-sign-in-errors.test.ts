import { GOOGLE_SIGN_IN_ERROR_CODES } from '@web-gastos/shared'
import { describe, expect, it } from 'vitest'

import {
  toGoogleSignInErrorCode,
  toWebGoogleRedirect,
} from '../../modules/auth/google-sign-in-errors.ts'

describe('toGoogleSignInErrorCode', () => {
  it.each([
    ['access_denied', 'GOOGLE_SIGN_IN_CANCELLED'],
    ['account_not_linked', 'ACCOUNT_NOT_LINKED'],
    ['email_not_verified', 'EMAIL_NOT_VERIFIED'],
  ])('traduce "%s" a %s', (betterAuthCode, expectedCode) => {
    expect(toGoogleSignInErrorCode(betterAuthCode)).toBe(expectedCode)
  })

  it.each([
    'state_mismatch',
    'state_not_found',
    'invalid_code',
    'internal_server_error',
    'algo_nuevo',
  ])(
    'traduce "%s" (y cualquier code que no esté en la tabla) a GOOGLE_SIGN_IN_FAILED',
    (betterAuthCode) => {
      expect(toGoogleSignInErrorCode(betterAuthCode)).toBe('GOOGLE_SIGN_IN_FAILED')
    },
  )

  it('el resultado siempre es uno de los cuatro code de GOOGLE_SIGN_IN_ERROR_CODES', () => {
    expect(GOOGLE_SIGN_IN_ERROR_CODES).toContain(toGoogleSignInErrorCode('lo-que-sea'))
  })
})

describe('toWebGoogleRedirect', () => {
  it('reemplaza error por el code propio y borra error_description, conservando el resto de los parámetros', () => {
    const result = toWebGoogleRedirect(
      'http://localhost:5173/login?desde=x&error=account_not_linked&error_description=Ya%20tenes%20cuenta',
    )

    expect(result).toEqual({
      location: 'http://localhost:5173/login?desde=x&error=ACCOUNT_NOT_LINKED',
      originalErrorCode: 'account_not_linked',
    })
  })

  it('un code desconocido también se traduce a GOOGLE_SIGN_IN_FAILED', () => {
    const result = toWebGoogleRedirect('http://localhost:5173/login?error=state_mismatch')

    expect(result.location).toBe('http://localhost:5173/login?error=GOOGLE_SIGN_IN_FAILED')
  })

  it('una dirección de éxito (sin error) queda igual', () => {
    const result = toWebGoogleRedirect('http://localhost:5173/?token=abc')

    expect(result).toEqual({
      location: 'http://localhost:5173/?token=abc',
      originalErrorCode: null,
    })
  })

  it('una dirección relativa con error queda relativa', () => {
    const result = toWebGoogleRedirect('/login?error=access_denied&error_description=x')

    expect(result.location).toBe('/login?error=GOOGLE_SIGN_IN_CANCELLED')
  })

  it('una dirección relativa de éxito (sin error) queda igual', () => {
    expect(toWebGoogleRedirect('/').location).toBe('/')
  })
})
