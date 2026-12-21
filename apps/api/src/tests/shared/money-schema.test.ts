import { moneySchema } from '@web-gastos/shared'
import type { OpenAPIV3 } from 'openapi-types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { buildTestApp } from '../helpers/test-app.ts'

/**
 * `moneySchema` todavía no lo usa ningún endpoint de negocio (llega con espacios y gastos). Acá
 * se registra una ruta de ejemplo, igual que hace `swagger.plugin.test.ts`, para probar que la
 * API lo aplica correctamente: 400 con el detalle del campo y el contrato documentado.
 */
describe('la API valida montos con moneySchema', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
    app.post(
      '/api/ejemplo-monto',
      {
        schema: {
          tags: ['health'],
          summary: 'Ruta de ejemplo para montos',
          body: moneySchema,
          response: { 200: moneySchema },
        },
      },
      (request) => request.body,
    )
  })

  afterEach(async () => {
    await app.close()
  })

  it('responde 400 VALIDATION_ERROR si amountCents tiene decimales', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/ejemplo-monto',
      payload: { amountCents: 1500.5, currency: 'ARS' },
    })

    expect(response.statusCode).toBe(400)
    const body = response.json<{ error: { code: string; details: unknown } }>()
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(JSON.stringify(body.error.details)).toContain('amountCents')
  })

  it('responde 200 con un monto válido', async () => {
    const monto = { amountCents: 150000, currency: 'ARS' }

    const response = await app.inject({ method: 'POST', url: '/api/ejemplo-monto', payload: monto })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual(monto)
  })

  it('documenta amountCents como integer con ejemplo 150000 y currency con ejemplo ARS', async () => {
    const response = await app.inject({ method: 'GET', url: '/docs/json' })

    const document = response.json<OpenAPIV3.Document>()
    const requestBody = document.paths['/api/ejemplo-monto']?.post?.requestBody as
      OpenAPIV3.RequestBodyObject | undefined
    const schema = requestBody?.content?.['application/json']?.schema as
      OpenAPIV3.SchemaObject | undefined
    const amountCentsSchema = schema?.properties?.amountCents as OpenAPIV3.SchemaObject
    const currencySchema = schema?.properties?.currency as OpenAPIV3.SchemaObject

    expect(amountCentsSchema).toMatchObject({ type: 'integer', example: 150000 })
    expect(currencySchema).toMatchObject({ example: 'ARS' })
  })
})
