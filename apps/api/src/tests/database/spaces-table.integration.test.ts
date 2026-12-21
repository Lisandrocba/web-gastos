import { randomUUID } from 'node:crypto'

import { DEFAULT_CURRENCY } from '@web-gastos/shared'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { PrismaClient } from '../../config/database.ts'
import { createTestPrisma } from '../helpers/test-database.ts'

describe('tabla spaces (integración)', () => {
  let prisma: PrismaClient
  let createdSpaceIds: string[] = []

  beforeAll(async () => {
    prisma = await createTestPrisma()
  })

  afterEach(async () => {
    if (createdSpaceIds.length === 0) return

    await prisma.space.deleteMany({ where: { id: { in: createdSpaceIds } } })
    createdSpaceIds = []
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('guarda un espacio y lo lee con moneda ARS y fecha de creación por defecto', async () => {
    const created = await prisma.space.create({
      data: { name: 'Casa', type: 'HOME' },
    })
    createdSpaceIds.push(created.id)

    const found = await prisma.space.findUniqueOrThrow({ where: { id: created.id } })

    expect(found.id).toBe(created.id)
    expect(found.currency).toBe(DEFAULT_CURRENCY)
    expect(found.createdAt).toBeInstanceOf(Date)
  })

  it('respeta la moneda indicada al crear el espacio', async () => {
    const created = await prisma.space.create({
      data: { name: 'Empresa', type: 'BUSINESS', currency: 'USD' },
    })
    createdSpaceIds.push(created.id)

    const found = await prisma.space.findUniqueOrThrow({ where: { id: created.id } })

    expect(found.currency).toBe('USD')
  })

  it('rechaza un tipo de espacio que no existe', async () => {
    const id = randomUUID()

    const insert = prisma.$executeRaw`
      INSERT INTO spaces (id, name, type)
      VALUES (${id}, 'Inválido', 'OTRO'::space_type)
    `

    await expect(insert).rejects.toThrow()
  })
})
