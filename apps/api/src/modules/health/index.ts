import type { FastifyInstance } from 'fastify'

import { createHealthController } from './health.controller.ts'
import { createHealthRepository } from './health.repository.ts'
import { registerHealthRoutes } from './health.routes.ts'
import { createHealthService } from './health.service.ts'

/**
 * Punto de entrada del módulo: arma las dependencias (repository → service → controller)
 * y registra las rutas. Es el módulo de referencia para copiar la estructura.
 */
export async function healthModule(app: FastifyInstance) {
  const healthRepository = createHealthRepository(app.prisma)
  const healthService = createHealthService({ healthRepository })
  const healthController = createHealthController(healthService)

  registerHealthRoutes(app, healthController)
}
