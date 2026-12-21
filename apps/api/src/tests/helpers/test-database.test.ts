import { afterEach, describe, expect, it } from 'vitest'

import { LOCAL_TEST_DATABASE_URL, createTestPrisma, getTestDatabaseUrl } from './test-database.ts'

describe('getTestDatabaseUrl', () => {
  afterEach(() => {
    delete process.env.DATABASE_URL_TEST
  })

  it('usa la URL local por defecto si no está definida DATABASE_URL_TEST', () => {
    const url = getTestDatabaseUrl()

    expect(url).toBe(LOCAL_TEST_DATABASE_URL)
  })

  it('usa DATABASE_URL_TEST cuando apunta a una base de test', () => {
    process.env.DATABASE_URL_TEST = 'postgresql://user:pass@localhost:5432/otra_test'

    const url = getTestDatabaseUrl()

    expect(url).toBe('postgresql://user:pass@localhost:5432/otra_test')
  })

  it('se niega a usar una base que no termina en _test', () => {
    process.env.DATABASE_URL_TEST = 'postgresql://user:pass@localhost:5432/web_gastos'

    expect(() => getTestDatabaseUrl()).toThrow(/no termina en "_test"/)
  })
})

describe('createTestPrisma', () => {
  afterEach(() => {
    delete process.env.DATABASE_URL_TEST
  })

  it('crea un cliente conectado a la base de test', async () => {
    const prisma = await createTestPrisma()

    await expect(prisma.$queryRaw`SELECT 1`).resolves.toBeDefined()
    await prisma.$disconnect()
  })

  it('falla con un mensaje que indica cómo levantar la base si no puede conectarse', async () => {
    process.env.DATABASE_URL_TEST = 'postgresql://gastos:gastos@localhost:59999/web_gastos_test'

    await expect(createTestPrisma()).rejects.toThrow(/Levantá la base con `yarn db:up`/)
  }, 10000)
})
