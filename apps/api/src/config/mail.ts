import type { FastifyBaseLogger } from 'fastify'

import { createLogMailSender } from '../shared/mail/log-mail-sender.ts'
import type { MailSender } from '../shared/mail/mail-sender.ts'
import { createResendMailSender } from '../shared/mail/resend-mail-sender.ts'
import type { Env } from './env.ts'

/** Remitente fuera de producción, donde `MAIL_FROM` no hace falta (no sale ningún mail real). */
export const DEFAULT_DEV_MAIL_FROM = 'Web Gastos <no-reply@localhost>'

/**
 * Arma el `MailSender` según el entorno: Resend en producción (necesita `RESEND_API_KEY` y
 * `MAIL_FROM`, validadas en `config/env.ts`), el log en el resto.
 */
export function createMailSender(env: Env, logger: FastifyBaseLogger): MailSender {
  const from = env.MAIL_FROM ?? DEFAULT_DEV_MAIL_FROM

  // `parseEnv` ya garantizó `RESEND_API_KEY` en producción: si está, usamos Resend.
  if (env.NODE_ENV === 'production' && env.RESEND_API_KEY) {
    return createResendMailSender({ apiKey: env.RESEND_API_KEY, from })
  }

  return createLogMailSender(logger)
}
