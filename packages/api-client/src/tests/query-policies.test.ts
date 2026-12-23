import { describe, expect, it } from 'vitest'

import { ApiError } from '../api-error.ts'
import { isSessionExpiredError, shouldRetryQuery } from '../query-policies.ts'

describe('shouldRetryQuery', () => {
  it('reintenta un error de red en el primer intento', () => {
    const error = new ApiError('network', 'No se pudo conectar con el servidor')

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(true)
  })

  it('reintenta un error de tiempo en el segundo intento', () => {
    const error = new ApiError('timeout', 'El servidor tardó demasiado en responder')

    const result = shouldRetryQuery(1, error)

    expect(result).toBe(true)
  })

  it('reintenta un error 500 del servidor', () => {
    const error = new ApiError('http', 'boom', { status: 500 })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(true)
  })

  it('reintenta un error 503 del servidor', () => {
    const error = new ApiError('http', 'boom', { status: 503 })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(true)
  })

  it('no reintenta una vez agotados los 2 reintentos (3 intentos en total)', () => {
    const error = new ApiError('http', 'boom', { status: 500 })

    const result = shouldRetryQuery(2, error)

    expect(result).toBe(false)
  })

  it('no reintenta un error 400', () => {
    const error = new ApiError('http', 'boom', { status: 400 })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })

  it('no reintenta un error 401', () => {
    const error = new ApiError('http', 'boom', { status: 401, code: 'UNAUTHORIZED' })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })

  it('no reintenta un error 404', () => {
    const error = new ApiError('http', 'boom', { status: 404 })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })

  it('no reintenta una respuesta inesperada', () => {
    const error = new ApiError('invalidResponse', 'boom', { status: 200 })

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })

  it('no reintenta un error http sin status (no se considera un error de servidor)', () => {
    const error = new ApiError('http', 'boom')

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })

  it('no reintenta un error que no es un ApiError', () => {
    const error = new Error('boom')

    const result = shouldRetryQuery(0, error)

    expect(result).toBe(false)
  })
})

describe('isSessionExpiredError', () => {
  it('reconoce un 401 con código UNAUTHORIZED como sesión vencida', () => {
    const error = new ApiError('http', 'boom', { status: 401, code: 'UNAUTHORIZED' })

    const result = isSessionExpiredError(error)

    expect(result).toBe(true)
  })

  it('no reconoce un 401 con otro código como sesión vencida', () => {
    const error = new ApiError('http', 'boom', { status: 401, code: 'INVALID_CREDENTIALS' })

    const result = isSessionExpiredError(error)

    expect(result).toBe(false)
  })

  it('no reconoce un 403 como sesión vencida', () => {
    const error = new ApiError('http', 'boom', { status: 403 })

    const result = isSessionExpiredError(error)

    expect(result).toBe(false)
  })

  it('no reconoce un error que no es un ApiError como sesión vencida', () => {
    const error = new Error('boom')

    const result = isSessionExpiredError(error)

    expect(result).toBe(false)
  })
})
