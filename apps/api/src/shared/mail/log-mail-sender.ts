import type { FastifyBaseLogger } from 'fastify'

import type { Mail, MailSender } from './mail-sender.ts'

/**
 * Fuera de producción no hay proveedor de mails: el mail queda en el log (con el texto plano,
 * que trae el link completo) para poder completar el flujo a mano.
 */
export function createLogMailSender(logger: FastifyBaseLogger): MailSender {
  async function send({ to, subject, text }: Mail): Promise<void> {
    logger.info({ to, subject, text }, 'Mail no enviado (fuera de producción)')
  }

  return { send }
}
