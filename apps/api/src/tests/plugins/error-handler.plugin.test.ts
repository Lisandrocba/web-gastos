import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { NotFoundError } from '../../shared/errors/app-error.ts'
import { buildTestApp } from '../helpers/test-app.ts'

describe('manejo de errores', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
    app.get('/error-de-negocio', () => {
      throw new NotFoundError('No existe el espacio', 'SPACE_NOT_FOUND')
    })
    app.get('/error-inesperado', () => {
      throw new Error('detalle interno que no tiene que salir')
    })
    app.post(
      '/con-validacion',
      { schema: { body: z.object({ amountCents: z.number().int() }) } },
      () => ({ ok: true }),
    )
  })

  afterEach(async () => {
    await app.close()
  })

  it('convierte un AppError en su status y código', async () => {
    const response = await app.inject({ method: 'GET', url: '/error-de-negocio' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({
      error: { code: 'SPACE_NOT_FOUND', message: 'No existe el espacio' },
    })
  })

  it('responde 400 con detalles cuando falla la validación', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/con-validacion',
      payload: { amountCents: 10.5 },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
    expect(response.json<{ error: { details: unknown } }>().error.details).toBeInstanceOf(Array)
  })

  it('respeta los errores de cliente propios de Fastify', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/con-validacion',
      headers: { 'content-type': 'application/json' },
      payload: '{ json roto',
    })

    expect(response.statusCode).toBe(400)
    expect(response.json<{ error: { code: string } }>().error.code).toMatch(/^FST_/)
  })

  it('oculta el detalle de los errores inesperados', async () => {
    const response = await app.inject({ method: 'GET', url: '/error-inesperado' })

    expect(response.statusCode).toBe(500)
    expect(response.json()).toEqual({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Ocurrió un error inesperado' },
    })
  })

  it('responde 404 con el mismo formato para rutas inexistentes', async () => {
    const response = await app.inject({ method: 'GET', url: '/no-existe' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ error: { code: 'ROUTE_NOT_FOUND' } })
  })
})
