import { describe, expect, it } from 'vitest'

import { buildTestApp, createFakePrisma } from '../helpers/test-app.ts'

describe('GET /api/health', () => {
  it('responde 200 cuando la base está arriba', async () => {
    const app = await buildTestApp()

    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok', database: 'up' })
    await app.close()
  })

  it('responde 503 cuando la base está caída', async () => {
    const { fake, prisma } = createFakePrisma()
    fake.$queryRaw.mockRejectedValue(new Error('sin conexión'))
    const app = await buildTestApp({ prisma })

    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expect(response.statusCode).toBe(503)
    expect(response.json()).toEqual({ status: 'degraded', database: 'down' })
    await app.close()
  })
})
