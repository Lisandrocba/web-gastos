import type { FastifyInstance } from 'fastify'

import type { HealthController } from './health.controller.ts'
import { healthResponseSchema } from './health.schema.ts'

export function registerHealthRoutes(app: FastifyInstance, controller: HealthController) {
  app.get(
    '/health',
    {
      schema: {
        tags: ['health'],
        summary: 'Estado de la API y de la base de datos',
        description: 'Responde 200 si la base contesta y 503 si no. No necesita sesión.',
        response: {
          200: healthResponseSchema,
          503: healthResponseSchema,
        },
      },
    },
    controller.getHealth,
  )
}
