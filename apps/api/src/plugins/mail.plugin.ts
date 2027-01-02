import fp from 'fastify-plugin'

import type { Env } from '../config/env.ts'
import { createMailSender } from '../config/mail.ts'
import type { MailSender } from '../shared/mail/mail-sender.ts'

interface MailPluginOptions {
  env: Env
  /** Se puede inyectar un sender propio (por ejemplo, el falso de los tests). */
  mailSender?: MailSender
}

/** Deja el `MailSender` disponible como `app.mailSender`. */
export const mailPlugin = fp<MailPluginOptions>(
  async (app, { env, mailSender = createMailSender(env, app.log) }) => {
    app.decorate('mailSender', mailSender)
  },
  { name: 'mail' },
)
