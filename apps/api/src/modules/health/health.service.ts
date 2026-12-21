import type { HealthRepository } from './health.repository.ts'
import type { HealthStatus } from './health.types.ts'

interface HealthServiceDependencies {
  healthRepository: HealthRepository
}

export function createHealthService({ healthRepository }: HealthServiceDependencies) {
  async function checkHealth(): Promise<HealthStatus> {
    const isDatabaseUp = await healthRepository.isDatabaseReachable()

    return {
      status: isDatabaseUp ? 'ok' : 'degraded',
      database: isDatabaseUp ? 'up' : 'down',
    }
  }

  return { checkHealth }
}

export type HealthService = ReturnType<typeof createHealthService>
