import { describe, expect, it } from 'vitest'

import { createPrismaClient } from '../../config/database.ts'

describe('createPrismaClient', () => {
  it('crea un cliente de Prisma con los modelos, sin conectarse todavía a la base', async () => {
    const prisma = createPrismaClient('postgresql://user:pass@localhost:5432/db')

    expect(typeof prisma.user.findMany).toBe('function')
    await prisma.$disconnect()
  })
})
