import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { REQUEST_ID_HEADER } from '../../plugins/request-id.plugin.ts'
import { buildTestApp } from '../helpers/test-app.ts'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

describe('x-request-id', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
  })

  afterEach(async () => {
    await app.close()
  })

  it('incluye un UUID en una respuesta exitosa', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.headers[REQUEST_ID_HEADER]).toMatch(UUID_PATTERN)
  })

  it('incluye un UUID en una respuesta de error', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/no-existe' })

    expect(response.statusCode).toBe(404)
    expect(response.headers[REQUEST_ID_HEADER]).toMatch(UUID_PATTERN)
  })

  it('genera un x-request-id distinto en dos requests seguidas', async () => {
    const primera = await app.inject({ method: 'GET', url: '/api/health' })
    const segunda = await app.inject({ method: 'GET', url: '/api/health' })

    expect(primera.headers[REQUEST_ID_HEADER]).not.toBe(segunda.headers[REQUEST_ID_HEADER])
  })

  it('ignora el x-request-id que manda el cliente y responde uno propio', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { [REQUEST_ID_HEADER]: 'abc' },
    })

    expect(response.headers[REQUEST_ID_HEADER]).not.toBe('abc')
    expect(response.headers[REQUEST_ID_HEADER]).toMatch(UUID_PATTERN)
  })
})
