import { describe, expect, it, vi } from 'vitest'

import type { MailSender } from '../../shared/mail/mail-sender.ts'
import { buildTestApp, buildTestEnv, createFakePrisma } from '../helpers/test-app.ts'

describe('plugins de infraestructura', () => {
  it('cierra la conexión de Prisma al apagar la app', async () => {
    const { fake, prisma } = createFakePrisma()
    const app = await buildTestApp({ prisma })

    await app.close()

    expect(fake.$disconnect).toHaveBeenCalledOnce()
  })

  it('deja disponible el mailSender inyectado como app.mailSender', async () => {
    const mailSender: MailSender = { send: vi.fn() }
    const app = await buildTestApp({ mailSender })

    expect(app.mailSender).toBe(mailSender)
    await app.close()
  })

  it('permite llamadas con cookies desde el front', async () => {
    const app = await buildTestApp()

    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/health',
      headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' },
    })

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(response.headers['access-control-allow-credentials']).toBe('true')
    await app.close()
  })

  it('publica la documentación OpenAPI fuera de producción', async () => {
    const app = await buildTestApp()

    const response = await app.inject({ method: 'GET', url: '/docs/json' })

    expect(response.statusCode).toBe(200)
    expect(response.json<{ paths: object }>().paths).toHaveProperty('/api/health')
    await app.close()
  })

  it('no publica la documentación en producción', async () => {
    const app = await buildTestApp({
      env: buildTestEnv({
        NODE_ENV: 'production',
        RESEND_API_KEY: 'x',
        MAIL_FROM: 'x',
        GOOGLE_CLIENT_ID: 'x',
        GOOGLE_CLIENT_SECRET: 'x',
      }),
    })

    const response = await app.inject({ method: 'GET', url: '/docs/json' })

    expect(response.statusCode).toBe(404)
    await app.close()
  })
})
