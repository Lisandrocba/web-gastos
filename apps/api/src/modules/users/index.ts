import type { FastifyInstance } from 'fastify'

import { createUsersController } from './users.controller.ts'
import { registerUsersRoutes } from './users.routes.ts'

/**
 * Punto de entrada del módulo. Hoy solo "quién soy" (`GET /users/me`); el perfil completo
 * (editar nombre, email, foto o contraseña) llega con LIS-20.
 */
export async function usersModule(app: FastifyInstance) {
  const controller = createUsersController()
  registerUsersRoutes(app, controller)
}
