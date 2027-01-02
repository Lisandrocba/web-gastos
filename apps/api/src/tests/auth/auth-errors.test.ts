import { describe, expect, it } from 'vitest'

import { AUTH_ERROR_MESSAGES, toAuthErrorBody } from '../../modules/auth/auth-errors.ts'

const BAD_REQUEST = 400

describe('toAuthErrorBody', () => {
  it.each(Object.entries(AUTH_ERROR_MESSAGES))(
    'traduce el code "%s" a su mensaje en español',
    (code, message) => {
      expect(toAuthErrorBody(BAD_REQUEST, { code, message: 'en inglés' })).toEqual({
        error: { code, message },
      })
    },
  )

  it('conserva un code desconocido con el mensaje genérico "No pudimos completar la operación"', () => {
    const result = toAuthErrorBody(BAD_REQUEST, { code: 'UN_CODE_NUEVO', message: 'whatever' })

    expect(result).toEqual({
      error: { code: 'UN_CODE_NUEVO', message: 'No pudimos completar la operación' },
    })
  })

  it('un 429 sin code responde TOO_MANY_REQUESTS (el 429 de Better Auth solo trae message)', () => {
    const result = toAuthErrorBody(429, { message: 'Too many requests' })

    expect(result).toEqual({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Hiciste demasiados intentos. Esperá unos segundos y probá de nuevo',
      },
    })
  })

  it('un 429 con code igual no cambia: siempre responde TOO_MANY_REQUESTS', () => {
    const result = toAuthErrorBody(429, { code: 'ALGO_RARO', message: 'x' })

    expect(result.error.code).toBe('TOO_MANY_REQUESTS')
  })

  it('un 5xx nunca expone su code ni mensaje original: responde INTERNAL_SERVER_ERROR', () => {
    const result = toAuthErrorBody(500, {
      code: 'PRISMA_ERROR',
      message: 'detalle interno sensible',
    })

    expect(result).toEqual({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Ocurrió un error inesperado' },
    })
  })

  it('un 503 también se trata como error inesperado', () => {
    const result = toAuthErrorBody(503, undefined)

    expect(result.error.code).toBe('INTERNAL_SERVER_ERROR')
  })

  it('sin code, responde el genérico según el status (404)', () => {
    const result = toAuthErrorBody(404, { message: 'not found' })

    expect(result).toEqual({
      error: { code: 'NOT_FOUND', message: 'No encontramos lo que buscabas' },
    })
  })

  it('sin code y con un status sin genérico declarado, responde BAD_REQUEST por defecto', () => {
    const result = toAuthErrorBody(418, { message: 'soy una tetera' })

    expect(result).toEqual({
      error: { code: 'BAD_REQUEST', message: 'La solicitud no es válida' },
    })
  })

  it('sin cuerpo (undefined) y sin genérico para ese status, responde el genérico por defecto', () => {
    const result = toAuthErrorBody(400, undefined)

    expect(result).toEqual({
      error: { code: 'BAD_REQUEST', message: 'La solicitud no es válida' },
    })
  })

  it('un cuerpo que no es un objeto (ej. un string) se trata como sin code', () => {
    const result = toAuthErrorBody(400, 'no es un objeto')

    expect(result.error.code).toBe('BAD_REQUEST')
  })

  it('un code que no es string (ej. un número) se trata como sin code', () => {
    const result = toAuthErrorBody(400, { code: 123 })

    expect(result.error.code).toBe('BAD_REQUEST')
  })
})
