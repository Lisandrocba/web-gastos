import { healthResponseSchema } from '@web-gastos/shared'
import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '../api-error.ts'
import { createApiClient } from '../api-client.ts'
import { createFetchMock, jsonResponse, pendingResponse, textResponse } from '../testing/index.ts'

const HEALTH_OK_BODY = { status: 'ok', database: 'up' } as const
const REQUEST_ID = '11111111-1111-4111-8111-111111111111'

describe('createApiClient', () => {
  it('con baseUrl vacía llama a la ruta relativa (mismo origen)', async () => {
    let capturedUrl: unknown
    const fetchSpy: typeof fetch = async (url) => {
      capturedUrl = url
      return jsonResponse(200, HEALTH_OK_BODY)
    }
    const client = createApiClient({ baseUrl: '', fetch: fetchSpy })

    await client.request({ path: '/api/health', schema: healthResponseSchema })

    expect(capturedUrl).toBe('/api/health')
  })

  it('con una baseUrl absoluta (con barra final) llama a esa dirección sin duplicar la barra', async () => {
    let capturedUrl: unknown
    const fetchSpy: typeof fetch = async (url) => {
      capturedUrl = url
      return jsonResponse(200, HEALTH_OK_BODY)
    }
    const client = createApiClient({ baseUrl: 'https://api.ejemplo.com/', fetch: fetchSpy })

    await client.request({ path: '/api/health', schema: healthResponseSchema })

    expect(capturedUrl).toBe('https://api.ejemplo.com/api/health')
  })

  it('manda las cookies de sesión y pide una respuesta JSON', async () => {
    let capturedInit: RequestInit | undefined
    const fetchSpy: typeof fetch = async (_url, init) => {
      capturedInit = init
      return jsonResponse(200, HEALTH_OK_BODY)
    }
    const client = createApiClient({ baseUrl: '', fetch: fetchSpy })

    await client.request({ path: '/api/health', schema: healthResponseSchema })

    expect(capturedInit).toMatchObject({
      credentials: 'include',
      headers: { accept: 'application/json' },
    })
  })

  it('con body lo manda como JSON y agrega la cabecera content-type', async () => {
    let capturedInit: RequestInit | undefined
    const fetchSpy: typeof fetch = async (_url, init) => {
      capturedInit = init
      return jsonResponse(200, HEALTH_OK_BODY)
    }
    const client = createApiClient({ baseUrl: '', fetch: fetchSpy })

    await client.request({
      path: '/api/health',
      method: 'POST',
      schema: healthResponseSchema,
      body: { foo: 'bar' },
    })

    expect(capturedInit).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ foo: 'bar' }),
      headers: { accept: 'application/json', 'content-type': 'application/json' },
    })
  })

  it('sin body no agrega la cabecera content-type', async () => {
    let capturedInit: RequestInit | undefined
    const fetchSpy: typeof fetch = async (_url, init) => {
      capturedInit = init
      return jsonResponse(200, HEALTH_OK_BODY)
    }
    const client = createApiClient({ baseUrl: '', fetch: fetchSpy })

    await client.request({ path: '/api/health', schema: healthResponseSchema })

    expect(capturedInit?.headers).not.toHaveProperty('content-type')
  })

  it('devuelve los datos validados de una respuesta exitosa', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => jsonResponse(200, HEALTH_OK_BODY)),
    })

    const result = await client.request({ path: '/api/health', schema: healthResponseSchema })

    expect(result).toEqual(HEALTH_OK_BODY)
  })

  it('una respuesta 200 que no es JSON se trata como respuesta inesperada', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() =>
        textResponse(200, 'esto no es JSON', { 'x-request-id': REQUEST_ID }),
      ),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({
      kind: 'invalidResponse',
      status: 200,
      requestId: REQUEST_ID,
    })
  })

  it('una respuesta 200 sin la forma documentada se trata como respuesta inesperada', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => jsonResponse(200, { status: 'ok' })),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toMatchObject({ kind: 'invalidResponse', status: 200 })
  })

  it('un error 500 con la forma estándar se convierte en un ApiError http con código, mensaje y detalle', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() =>
        jsonResponse(
          500,
          { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Ocurrió un error', details: ['x'] } },
          { 'x-request-id': REQUEST_ID },
        ),
      ),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toMatchObject({
      kind: 'http',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocurrió un error',
      requestId: REQUEST_ID,
      details: ['x'],
    })
  })

  it('un 503 con el cuerpo de health (sin la forma de error) da un ApiError con code null', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() =>
        jsonResponse(503, { status: 'degraded', database: 'down' }, { 'x-request-id': REQUEST_ID }),
      ),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toMatchObject({
      kind: 'http',
      status: 503,
      code: null,
      requestId: REQUEST_ID,
    })
  })

  it('un 500 sin cuerpo JSON (como el proxy de desarrollo con la API apagada) da un ApiError con code null', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => textResponse(500, '')),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toMatchObject({ kind: 'http', status: 500, code: null })
  })

  it('si fetch no se puede conectar, se trata como error de red', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => Promise.reject(new TypeError('Failed to fetch'))),
    })

    const promise = client.request({ path: '/api/health', schema: healthResponseSchema })

    await expect(promise).rejects.toMatchObject({ kind: 'network', status: null })
  })

  it('si no responde en 15 segundos, se corta y se trata como que tardó demasiado', async () => {
    vi.useFakeTimers()
    const client = createApiClient({ baseUrl: '', fetch: pendingResponse })
    let error: unknown
    const requestPromise = client
      .request({ path: '/api/health', schema: healthResponseSchema })
      .catch((caught: unknown) => {
        error = caught
      })

    await vi.advanceTimersByTimeAsync(14_999)
    expect(error).toBeUndefined()

    await vi.advanceTimersByTimeAsync(1)
    await requestPromise
    expect(error).toMatchObject({ kind: 'timeout', status: null })

    vi.useRealTimers()
  })

  it('si se cancela el pedido (signal abortado), relanza el error de cancelación en vez de un ApiError', async () => {
    const controller = new AbortController()
    const client = createApiClient({ baseUrl: '', fetch: pendingResponse })
    const requestPromise = client.request({
      path: '/api/health',
      schema: healthResponseSchema,
      signal: controller.signal,
    })

    controller.abort()

    await expect(requestPromise).rejects.not.toBeInstanceOf(ApiError)
    await expect(requestPromise).rejects.toMatchObject({ name: 'AbortError' })
  })
})
