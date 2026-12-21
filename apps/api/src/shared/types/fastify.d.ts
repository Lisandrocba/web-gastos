import type { PrismaClient } from '../../config/database.ts'
import type { Auth, SessionUser } from '../../modules/auth/auth.types.ts'

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
    auth: Auth
  }

  interface FastifyRequest {
    /** Usuario de la sesión. Solo está cargado en rutas protegidas con `requireSession`. */
    user: SessionUser | null
  }
}
