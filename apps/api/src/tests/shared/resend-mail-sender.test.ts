import { Resend } from 'resend'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createResendMailSender } from '../../shared/mail/resend-mail-sender.ts'

const sendMock = vi.fn()

vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(function FakeResend(this: { emails: unknown }) {
    this.emails = { send: sendMock }
  }),
}))

function buildMail() {
  return {
    to: 'ana@example.com',
    subject: 'Confirmá tu email en Web Gastos',
    html: '<p>Confirmá tu email</p>',
    text: 'Confirmá tu email',
  }
}

describe('createResendMailSender', () => {
  beforeEach(() => {
    sendMock.mockReset()
    vi.mocked(Resend).mockClear()
  })

  it('crea el cliente de Resend con la apiKey configurada', () => {
    createResendMailSender({ apiKey: 're_123abc', from: 'Web Gastos <no-reply@tu-dominio.com>' })

    expect(Resend).toHaveBeenCalledWith('re_123abc')
  })

  it('manda el mail con from, to, subject, html y text', async () => {
    sendMock.mockResolvedValue({ data: { id: 'mail-1' }, error: null })
    const sender = createResendMailSender({
      apiKey: 're_123abc',
      from: 'Web Gastos <no-reply@tu-dominio.com>',
    })

    await sender.send(buildMail())

    expect(sendMock).toHaveBeenCalledWith({
      from: 'Web Gastos <no-reply@tu-dominio.com>',
      to: 'ana@example.com',
      subject: 'Confirmá tu email en Web Gastos',
      html: '<p>Confirmá tu email</p>',
      text: 'Confirmá tu email',
    })
  })

  it('lanza si Resend devuelve un error', async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: 'Dominio no verificado' } })
    const sender = createResendMailSender({
      apiKey: 're_123abc',
      from: 'Web Gastos <no-reply@tu-dominio.com>',
    })

    await expect(sender.send(buildMail())).rejects.toThrow('Dominio no verificado')
  })
})
