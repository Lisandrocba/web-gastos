import { describe, expect, it, vi } from 'vitest'

import type { HealthRepository } from '../../modules/health/health.repository.ts'
import { createHealthService } from '../../modules/health/health.service.ts'

function buildService(isDatabaseReachable: boolean) {
  const healthRepository: HealthRepository = {
    isDatabaseReachable: vi.fn().mockResolvedValue(isDatabaseReachable),
  }
  return createHealthService({ healthRepository })
}

describe('healthService.checkHealth', () => {
  it('informa ok cuando la base responde', async () => {
    await expect(buildService(true).checkHealth()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    })
  })

  it('informa degradado cuando la base no responde', async () => {
    await expect(buildService(false).checkHealth()).resolves.toEqual({
      status: 'degraded',
      database: 'down',
    })
  })
})
