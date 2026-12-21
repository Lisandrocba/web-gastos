import type { FastifyReply, FastifyRequest } from 'fastify'

import type { HealthService } from './health.service.ts'

const SERVICE_UNAVAILABLE = 503

export function createHealthController(healthService: HealthService) {
  async function getHealth(_request: FastifyRequest, reply: FastifyReply) {
    const health = await healthService.checkHealth()
    const statusCode = health.status === 'ok' ? 200 : SERVICE_UNAVAILABLE

    return reply.status(statusCode).send(health)
  }

  return { getHealth }
}

export type HealthController = ReturnType<typeof createHealthController>
