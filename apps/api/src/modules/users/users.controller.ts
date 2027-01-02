import type { FastifyReply, FastifyRequest } from 'fastify'

import { UnauthorizedError } from '../../shared/errors/app-error.ts'
import type { CurrentUser } from './users.types.ts'

/**
 * "Quién soy" (ver specs/auth.md): siempre responde sobre el usuario de la sesión, nunca recibe
 * un id. Sin service ni repository: no hay reglas de negocio ni consultas propias.
 */
export function createUsersController() {
  async function getMe(request: FastifyRequest, reply: FastifyReply) {
    const { user } = request
    if (!user) {
      throw new UnauthorizedError()
    }

    const currentUser: CurrentUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image ?? null,
    }
    return reply.send(currentUser)
  }

  return { getMe }
}

export type UsersController = ReturnType<typeof createUsersController>
