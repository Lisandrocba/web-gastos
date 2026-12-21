import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { requireSession } from '../../hooks/require-session.hook.ts'
import { buildTestApp } from '../helpers/test-app.ts'

/** Cabeceras de seguridad de la tabla de `specs/base-del-back.md`, con sus valores exactos. */
const SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'origin-agent-cluster': '?1',
  'x-dns-prefetch-control': 'off',
  'x-download-options': 'noopen',
  'x-permitted-cross-domain-policies': 'none',
  'x-xss-protection': '0',
}

function expectSecurityHeaders(headers: Record<string, unknown>) {
  for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
    expect(headers[header]).toBe(value)
  }
  expect(headers['content-security-policy']).toBeDefined()
  expect(headers).not.toHaveProperty('x-powered-by')
}

describe('cabeceras de seguridad', () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>

  beforeEach(async () => {
    app = await buildTestApp()
    app.post(
      '/api/ejemplo-con-validacion',
      { schema: { body: z.object({ amountCents: z.number().int() }) } },
      () => ({ ok: true }),
    )
    app.get('/api/ejemplo-privado', { preHandler: requireSession }, () => ({ ok: true }))
  })

  afterEach(async () => {
    await app.close()
  })

  it('GET /api/health incluye todas las cabeceras de seguridad', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/health' })

    expectSecurityHeaders(response.headers)
  })

  it('la content-security-policy incluye default-src, frame-ancestors y object-src', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/health' })

    const csp = response.headers['content-security-policy']
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("object-src 'none'")
  })

  it('una ruta inexistente (404 ROUTE_NOT_FOUND) incluye las cabeceras de seguridad', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/no-existe' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ error: { code: 'ROUTE_NOT_FOUND' } })
    expectSecurityHeaders(response.headers)
  })

  it('un body inválido (400 VALIDATION_ERROR) incluye las cabeceras de seguridad', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/ejemplo-con-validacion',
      payload: { amountCents: 'no-es-un-numero' },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
    expectSecurityHeaders(response.headers)
  })

  it('una request sin sesión (401 UNAUTHORIZED) incluye las cabeceras de seguridad', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/ejemplo-privado' })

    expect(response.statusCode).toBe(401)
    expect(response.json()).toMatchObject({ error: { code: 'UNAUTHORIZED' } })
    expectSecurityHeaders(response.headers)
  })

  it('GET /api/auth/get-session incluye las cabeceras de seguridad', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/auth/get-session' })

    expect(response.statusCode).toBe(200)
    expectSecurityHeaders(response.headers)
  })

  it('el preflight OPTIONS desde WEB_ORIGIN mantiene el CORS y suma las cabeceras de seguridad', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/health',
      headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' },
    })

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(response.headers['access-control-allow-credentials']).toBe('true')
    expectSecurityHeaders(response.headers)
  })

  it('GET /docs responde 200 con HTML fuera de producción', async () => {
    const response = await app.inject({ method: 'GET', url: '/docs' })

    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('text/html')
  })
})
