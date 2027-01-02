import type { FastifyInstance } from 'fastify'

import { sessionSecurity } from '../../config/openapi.config.ts'
import { requireSession } from '../../hooks/require-session.hook.ts'
import { errorResponseSchema } from '../../shared/schemas/error-response.schema.ts'
import type { UsersController } from './users.controller.ts'
import { currentUserSchema } from './users.schema.ts'

export function registerUsersRoutes(app: FastifyInstance, controller: UsersController) {
  app.get(
    '/users/me',
    {
      preHandler: requireSession,
      schema: {
        tags: ['users'],
        summary: 'Usuario logueado ("quién soy")',
        description:
          'Datos básicos del usuario de la sesión. No recibe parámetros: siempre responde ' +
          'sobre el usuario de la cookie, nunca sobre el de otra persona.',
        security: sessionSecurity,
        response: {
          200: currentUserSchema,
          401: errorResponseSchema,
        },
      },
    },
    controller.getMe,
  )
}
