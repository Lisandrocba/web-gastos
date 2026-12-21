import { createPrismaClient, type PrismaClient } from '../../config/database.ts'

/** Base de test por defecto: la que crea `docker-compose.yml` (servicio `prisma-test`). */
export const LOCAL_TEST_DATABASE_URL = 'postgresql://gastos:gastos@localhost:5432/web_gastos_test'

const TEST_DATABASE_SUFFIX = '_test'

/**
 * URL de la base de test: `DATABASE_URL_TEST` si está definida, si no `LOCAL_TEST_DATABASE_URL`.
 * Se niega a devolver una URL cuya base no termine en `_test`, para que un `DATABASE_URL_TEST`
 * mal puesto no borre datos de desarrollo.
 */
export function getTestDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_TEST ?? LOCAL_TEST_DATABASE_URL
  const databaseName = new URL(url).pathname.replace('/', '')

  if (!databaseName.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `DATABASE_URL_TEST apunta a "${databaseName}", que no termina en "${TEST_DATABASE_SUFFIX}". ` +
        'Los tests de integración solo corren contra una base de test, para no arriesgar los ' +
        'datos de desarrollo.',
    )
  }

  return url
}

/**
 * Crea un cliente de Prisma contra la base de test y verifica la conexión antes de devolverlo,
 * para que un test que la necesita falle con un mensaje claro en vez de con un timeout.
 */
export async function createTestPrisma(): Promise<PrismaClient> {
  const prisma = createPrismaClient(getTestDatabaseUrl())

  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (error) {
    await prisma.$disconnect()
    throw new Error(
      'No se pudo conectar a la base de test. Levantá la base con `yarn db:up` y aplicá las ' +
        'migraciones con `yarn docker:migrate`.',
      { cause: error },
    )
  }

  return prisma
}
