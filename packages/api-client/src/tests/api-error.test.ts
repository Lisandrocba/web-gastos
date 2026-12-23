import { describe, expect, it } from 'vitest'

import { ApiError, isApiError } from '../api-error.ts'

describe('ApiError', () => {
  it('sin opciones deja status, code y requestId en null y details sin definir', () => {
    const error = new ApiError('network', 'No se pudo conectar con el servidor')

    expect(error).toMatchObject({
      kind: 'network',
      message: 'No se pudo conectar con el servidor',
      status: null,
      code: null,
      requestId: null,
      details: undefined,
    })
  })

  it('con opciones completas guarda cada campo', () => {
    const error = new ApiError('http', 'boom', {
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      requestId: '11111111-1111-4111-8111-111111111111',
      details: ['detalle'],
    })

    expect(error).toMatchObject({
      kind: 'http',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      requestId: '11111111-1111-4111-8111-111111111111',
      details: ['detalle'],
    })
  })
})

describe('isApiError', () => {
  it('reconoce una instancia de ApiError', () => {
    const error = new ApiError('network', 'No se pudo conectar con el servidor')

    expect(isApiError(error)).toBe(true)
  })

  it('no reconoce un Error común', () => {
    const error = new Error('boom')

    expect(isApiError(error)).toBe(false)
  })

  it('no reconoce un valor que no es un error', () => {
    expect(isApiError('boom')).toBe(false)
  })
})
