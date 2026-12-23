import { ApiError } from '@web-gastos/api-client'
import { describe, expect, it, vi } from 'vitest'

import type { ApiErrorReport } from '../createQueryClient.ts'
import { createQueryClient } from '../createQueryClient.ts'

/** Primer `report` con el que se llamó a `onApiError`, ya probado que se llamó al menos una vez. */
function firstApiErrorReport(onApiError: ReturnType<typeof vi.fn>): ApiErrorReport {
  return onApiError.mock.calls[0]![0] as ApiErrorReport
}

describe('createQueryClient', () => {
  it('una consulta que responde 500 se reintenta hasta agotar los 3 intentos en total', async () => {
    const queryFn = vi.fn().mockRejectedValue(new ApiError('http', 'boom', { status: 500 }))
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(queryFn).toHaveBeenCalledTimes(3)
  })

  it('una consulta que responde 404 no se reintenta (un solo intento)', async () => {
    const queryFn = vi.fn().mockRejectedValue(new ApiError('http', 'boom', { status: 404 }))
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(queryFn).toHaveBeenCalledTimes(1)
  })

  it('una mutation que responde 500 no se reintenta sola', async () => {
    const mutationFn = vi.fn().mockRejectedValue(new ApiError('http', 'boom', { status: 500 }))
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })
    const mutation = queryClient.getMutationCache().build(queryClient, { mutationFn })

    await mutation.execute(undefined).catch(() => undefined)

    expect(mutationFn).toHaveBeenCalledTimes(1)
  })

  it('una consulta con 401 UNAUTHORIZED avisa la sesión vencida y deja la caché vacía', async () => {
    const onSessionExpired = vi.fn()
    const queryFn = vi
      .fn()
      .mockRejectedValue(new ApiError('http', 'boom', { status: 401, code: 'UNAUTHORIZED' }))
    const queryClient = createQueryClient({
      onSessionExpired,
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onSessionExpired).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
  })

  it('una mutation con 401 UNAUTHORIZED avisa la sesión vencida', async () => {
    const onSessionExpired = vi.fn()
    const mutationFn = vi
      .fn()
      .mockRejectedValue(new ApiError('http', 'boom', { status: 401, code: 'UNAUTHORIZED' }))
    const queryClient = createQueryClient({
      onSessionExpired,
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })
    const mutation = queryClient.getMutationCache().build(queryClient, { mutationFn })

    await mutation.execute(undefined).catch(() => undefined)

    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('un 401 con otro código no avisa la sesión vencida', async () => {
    const onSessionExpired = vi.fn()
    const queryFn = vi
      .fn()
      .mockRejectedValue(new ApiError('http', 'boom', { status: 401, code: 'INVALID_CREDENTIALS' }))
    const queryClient = createQueryClient({
      onSessionExpired,
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('un error que no es de la API no avisa la sesión vencida', async () => {
    const onSessionExpired = vi.fn()
    const queryFn = vi.fn().mockRejectedValue(new Error('boom'))
    const queryClient = createQueryClient({
      onSessionExpired,
      onApiError: vi.fn(),
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('una consulta que agota sus reintentos avisa el error una sola vez, con el queryHash y un "retry"', async () => {
    const error = new ApiError('http', 'boom', { status: 500 })
    const queryFn = vi.fn().mockRejectedValue(error)
    const onApiError = vi.fn()
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError,
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onApiError).toHaveBeenCalledTimes(1)
    const report = firstApiErrorReport(onApiError)
    const [query] = queryClient.getQueryCache().getAll()
    expect(query).toBeDefined()
    expect(report.id).toBe(query!.queryHash)
    expect(report.error).toBe(error)
    expect(report.retry).toEqual(expect.any(Function))
  })

  it('el "retry" del reporte vuelve a pedir la consulta', async () => {
    const queryFn = vi.fn().mockRejectedValue(new ApiError('http', 'boom', { status: 500 }))
    const onApiError = vi.fn()
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError,
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })
    // Agota los 3 intentos automáticos y recién ahí avisa el error con el "retry" manual.
    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)
    const report = firstApiErrorReport(onApiError)
    queryFn.mockReset().mockResolvedValue('ok')

    report.retry!()

    await vi.waitFor(() => expect(queryClient.getQueryData(['test'])).toBe('ok'))
    expect(queryFn).toHaveBeenCalledTimes(1)
  })

  it('una mutation que falla avisa el error sin "retry" (las acciones no se reintentan solas)', async () => {
    const error = new ApiError('http', 'boom', { status: 500 })
    const mutationFn = vi.fn().mockRejectedValue(error)
    const onApiError = vi.fn()
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError,
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })
    const mutation = queryClient.getMutationCache().build(queryClient, { mutationFn })

    await mutation.execute(undefined).catch(() => undefined)

    expect(onApiError).toHaveBeenCalledTimes(1)
    const report = firstApiErrorReport(onApiError)
    expect(report.error).toBe(error)
    expect(report.retry).toBeUndefined()
  })

  it('un 401 UNAUTHORIZED no avisa la notificación de error', async () => {
    const onApiError = vi.fn()
    const queryFn = vi
      .fn()
      .mockRejectedValue(new ApiError('http', 'boom', { status: 401, code: 'UNAUTHORIZED' }))
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError,
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onApiError).not.toHaveBeenCalled()
  })

  it('un 401 con otro código sí avisa la notificación de error', async () => {
    const onApiError = vi.fn()
    const queryFn = vi
      .fn()
      .mockRejectedValue(new ApiError('http', 'boom', { status: 401, code: 'INVALID_CREDENTIALS' }))
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError,
      onApiErrorResolved: vi.fn(),
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn }).catch(() => undefined)

    expect(onApiError).toHaveBeenCalledTimes(1)
  })

  it('cuando una consulta vuelve a responder bien, avisa que se resolvió con su queryHash', async () => {
    const queryFn = vi.fn().mockResolvedValue('ok')
    const onApiErrorResolved = vi.fn()
    const queryClient = createQueryClient({
      onSessionExpired: vi.fn(),
      onApiError: vi.fn(),
      onApiErrorResolved,
      retryDelay: 0,
    })

    await queryClient.fetchQuery({ queryKey: ['test'], queryFn })

    const [query] = queryClient.getQueryCache().getAll()
    expect(query).toBeDefined()
    expect(onApiErrorResolved).toHaveBeenCalledWith(query!.queryHash)
  })
})
