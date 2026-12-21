import type { PrismaClient } from '../../config/database.ts'

export function createHealthRepository(prisma: PrismaClient) {
  async function isDatabaseReachable(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`
      return true
    } catch {
      return false
    }
  }

  return { isDatabaseReachable }
}

export type HealthRepository = ReturnType<typeof createHealthRepository>
