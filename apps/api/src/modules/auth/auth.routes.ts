import type { FastifyInstance } from 'fastify'

import type { AuthController } from './auth.controller.ts'

export function registerAuthRoutes(app: FastifyInstance, controller: AuthController) {
  app.route({
    method: ['GET', 'POST'],
    url: '/auth/*',
    schema: { hide: true },
    handler: controller.handle,
  })
}
