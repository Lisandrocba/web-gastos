import type { FastifyBaseLogger } from 'fastify'
import { describe, expect, it, vi } from 'vitest'

import { createLogMailSender } from '../../shared/mail/log-mail-sender.ts'

function fakeLogger(): FastifyBaseLogger {
  return { info: vi.fn() } as unknown as FastifyBaseLogger
}

describe('createLogMailSender', () => {
  it('escribe el destinatario, el asunto y el texto con el link en el log', async () => {
    const logger = fakeLogger()
    const sender = createLogMailSender(logger)
    const text = 'Confirmar email: http://localhost:5173/verificar-email?token=abc123'

    await sender.send({
      to: 'ana@example.com',
      subject: 'Confirmá tu email en Web Gastos',
      html: '<p>Confirmá tu email</p>',
      text,
    })

    expect(logger.info).toHaveBeenCalledWith(
      { to: 'ana@example.com', subject: 'Confirmá tu email en Web Gastos', text },
      'Mail no enviado (fuera de producción)',
    )
  })

  it('no lanza ni manda el mail por ningún proveedor', async () => {
    const sender = createLogMailSender(fakeLogger())

    await expect(
      sender.send({ to: 'ana@example.com', subject: 'asunto', html: '<p></p>', text: 'texto' }),
    ).resolves.toBeUndefined()
  })
})
