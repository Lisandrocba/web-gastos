import { describe, expect, it } from 'vitest'

import { healthResponseSchema } from '../health.schema.ts'

describe('healthResponseSchema', () => {
  it('acepta la API y la base funcionando', () => {
    const result = healthResponseSchema.safeParse({ status: 'ok', database: 'up' })

    expect(result).toMatchObject({ success: true, data: { status: 'ok', database: 'up' } })
  })

  it('acepta la API funcionando con la base caída', () => {
    const result = healthResponseSchema.safeParse({ status: 'degraded', database: 'down' })

    expect(result).toMatchObject({
      success: true,
      data: { status: 'degraded', database: 'down' },
    })
  })

  it('rechaza una respuesta sin database', () => {
    const result = healthResponseSchema.safeParse({ status: 'ok' })

    expect(result.success).toBe(false)
  })

  it('rechaza un status que no es "ok" ni "degraded"', () => {
    const result = healthResponseSchema.safeParse({ status: 'desconocido', database: 'up' })

    expect(result.success).toBe(false)
  })
})
