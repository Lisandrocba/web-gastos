import type { FastifyBaseLogger } from 'fastify'
import { describe, expect, it, vi } from 'vitest'

import { createMailSender } from '../../config/mail.ts'
import { createLogMailSender } from '../../shared/mail/log-mail-sender.ts'
import { createResendMailSender } from '../../shared/mail/resend-mail-sender.ts'
import { buildTestEnv } from '../helpers/test-app.ts'

vi.mock('../../shared/mail/resend-mail-sender.ts', () => ({
  createResendMailSender: vi.fn().mockReturnValue({ send: vi.fn(), marker: 'resend' }),
}))

vi.mock('../../shared/mail/log-mail-sender.ts', () => ({
  createLogMailSender: vi.fn().mockReturnValue({ send: vi.fn(), marker: 'log' }),
}))

function fakeLogger(): FastifyBaseLogger {
  return { info: vi.fn() } as unknown as FastifyBaseLogger
}

describe('createMailSender', () => {
  it('en producción con RESEND_API_KEY y MAIL_FROM arma el sender de Resend', () => {
    const env = buildTestEnv({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_123abc',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
      GOOGLE_CLIENT_ID: 'id',
      GOOGLE_CLIENT_SECRET: 'secret',
    })
    const logger = fakeLogger()

    const sender = createMailSender(env, logger)

    expect(createResendMailSender).toHaveBeenCalledWith({
      apiKey: 're_123abc',
      from: 'Web Gastos <no-reply@tu-dominio.com>',
    })
    expect(sender).toMatchObject({ marker: 'resend' })
  })

  it('fuera de producción arma el sender de log, aunque haya RESEND_API_KEY y MAIL_FROM', () => {
    const env = buildTestEnv({
      NODE_ENV: 'test',
      RESEND_API_KEY: 're_123abc',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
    })
    const logger = fakeLogger()

    const sender = createMailSender(env, logger)

    expect(createLogMailSender).toHaveBeenCalledWith(logger)
    expect(sender).toMatchObject({ marker: 'log' })
  })

  it('fuera de producción, sin MAIL_FROM, también elige el sender de log', () => {
    const env = buildTestEnv()
    const logger = fakeLogger()

    const sender = createMailSender(env, logger)

    expect(createLogMailSender).toHaveBeenCalledWith(logger)
    expect(sender).toMatchObject({ marker: 'log' })
  })
})
