import { vi } from 'vitest'

import type { Mail, MailSender } from '../../shared/mail/mail-sender.ts'

const URL_PATTERN = /https?:\/\/\S+/

interface FakeMailSenderOptions {
  /** Si es `true`, `send` rechaza: simula que el proveedor de mails falló. */
  failing?: boolean
}

/**
 * Doble de `MailSender` para tests: no manda nada de verdad, guarda cada mail en `sentMails` y
 * permite sacar el token de verificación del link que trae el texto plano del último mail
 * mandado a un destinatario.
 */
export function createFakeMailSender({ failing = false }: FakeMailSenderOptions = {}) {
  const sentMails: Mail[] = []

  const send = vi.fn(async (mail: Mail) => {
    if (failing) {
      throw new Error('El proveedor de mails falló')
    }
    sentMails.push(mail)
  })

  const mailSender: MailSender = { send }

  /** Busca el último mail mandado a `to` y saca el `token` del link de su texto plano. */
  function findVerificationToken(to: string): string {
    const lastMailToRecipient = sentMails.filter((mail) => mail.to === to).at(-1)
    if (!lastMailToRecipient) {
      throw new Error(`No se mandó ningún mail a ${to}`)
    }

    const linkMatch = URL_PATTERN.exec(lastMailToRecipient.text)
    if (!linkMatch) {
      throw new Error(`El mail a ${to} no trae ningún link`)
    }

    const token = new URL(linkMatch[0]).searchParams.get('token')
    if (!token) {
      throw new Error(`El link del mail a ${to} no trae token`)
    }

    return token
  }

  return { mailSender, sentMails, findVerificationToken }
}
