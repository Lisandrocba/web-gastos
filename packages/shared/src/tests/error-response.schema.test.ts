import { describe, expect, it } from 'vitest'

import { errorResponseSchema } from '../error-response.schema.ts'

describe('errorResponseSchema', () => {
  it('acepta un error sin details', () => {
    const body = { error: { code: 'ROUTE_NOT_FOUND', message: 'No existe la ruta GET /api/x' } }

    const result = errorResponseSchema.safeParse(body)

    expect(result).toMatchObject({ success: true, data: body })
  })

  it('acepta un error con details', () => {
    const body = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos enviados no son válidos',
        details: [],
      },
    }

    const result = errorResponseSchema.safeParse(body)

    expect(result).toMatchObject({ success: true, data: body })
  })

  it('rechaza un error sin code', () => {
    const result = errorResponseSchema.safeParse({ error: { message: 'sin código' } })

    expect(result.success).toBe(false)
  })

  it('rechaza un error sin message', () => {
    const result = errorResponseSchema.safeParse({ error: { code: 'SIN_MENSAJE' } })

    expect(result.success).toBe(false)
  })

  it('rechaza un cuerpo sin la clave error', () => {
    const result = errorResponseSchema.safeParse({ code: 'X', message: 'y' })

    expect(result.success).toBe(false)
  })
})
