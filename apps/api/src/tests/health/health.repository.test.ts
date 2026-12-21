import { describe, expect, it } from 'vitest'

import { createHealthRepository } from '../../modules/health/health.repository.ts'
import { createFakePrisma } from '../helpers/test-app.ts'

describe('healthRepository.isDatabaseReachable', () => {
  it('devuelve true si la consulta a la base funciona', async () => {
    const { prisma } = createFakePrisma()

    await expect(createHealthRepository(prisma).isDatabaseReachable()).resolves.toBe(true)
  })

  it('devuelve false si la consulta falla', async () => {
    const { fake, prisma } = createFakePrisma()
    fake.$queryRaw.mockRejectedValue(new Error('sin conexión'))

    await expect(createHealthRepository(prisma).isDatabaseReachable()).resolves.toBe(false)
  })
})
