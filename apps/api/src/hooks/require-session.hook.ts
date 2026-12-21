import type { FastifyRequest } from 'fastify'

import { getSessionUser } from '../modules/auth/auth.service.ts'
import { UnauthorizedError } from '../shared/errors/app-error.ts'
import { toWebHeaders } from '../shared/utils/http.utils.ts'

/**
 * preHandler para rutas que necesitan un usuario logueado.
 * Uso: `app.get('/spaces', { preHandler: requireSession }, controller.list)`
 * Después de este hook, `request.user` siempre tiene al usuario.
 */
export async function requireSession(request: FastifyRequest) {
  const user = await getSessionUser(request.server.auth, toWebHeaders(request.headers))

  if (!user) {
    throw new UnauthorizedError()
  }

  request.user = user
}
