import { Resend } from 'resend'

import type { Mail, MailSender } from './mail-sender.ts'

interface ResendMailSenderOptions {
  apiKey: string
  from: string
}

/**
 * Manda mails con Resend (https://resend.com), el proveedor en producción. Único archivo que
 * importa el SDK de Resend: cambiar de proveedor implica tocar solo este archivo y `config/mail.ts`.
 *
 * El SDK no lanza ante un error del proveedor, devuelve `{ data: null, error }`: lo convertimos
 * en una excepción para que todo `MailSender` se comporte igual.
 */
export function createResendMailSender({ apiKey, from }: ResendMailSenderOptions): MailSender {
  const resend = new Resend(apiKey)

  async function send({ to, subject, html, text }: Mail): Promise<void> {
    const { error } = await resend.emails.send({ from, to, subject, html, text })

    if (error) {
      throw new Error(error.message)
    }
  }

  return { send }
}
