import type { PrismaClient } from '../../config/database.ts'
import type { Auth, SessionUser } from '../../modules/auth/auth.types.ts'
import type { MailSender } from '../mail/mail-sender.ts'

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
    auth: Auth
    mailSender: MailSender
  }

  interface FastifyRequest {
    /** Usuario de la sesión. Solo está cargado en rutas protegidas con `requireSession`. */
    user: SessionUser | null
  }
}
