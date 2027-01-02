/** Mail a mandar: siempre con versión HTML y versión en texto plano. */
export interface Mail {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Puerta única para mandar mails. Cada implementación decide el proveedor real (Resend en
 * producción, el log fuera de ella), así que el dominio nunca conoce el proveedor.
 */
export interface MailSender {
  /** Manda el mail. Lanza si el proveedor no pudo entregarlo. */
  send(mail: Mail): Promise<void>
}
