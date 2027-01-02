import { amountCentsSchema } from '@web-gastos/shared'
import type { OpenAPIV3 } from 'openapi-types'
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { SESSION_COOKIE_SCHEME, sessionSecurity } from '../../config/openapi.config.ts'
import { requireSession } from '../../hooks/require-session.hook.ts'
import { AUTH_TAG } from '../../modules/auth/auth.openapi.ts'
import { errorResponseSchema } from '../../shared/schemas/error-response.schema.ts'
import { buildTestApp } from '../helpers/test-app.ts'

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const

interface DocumentedOperation {
  route: string
  operation: OpenAPIV3.OperationObject
}

function listOperations(document: OpenAPIV3.Document): DocumentedOperation[] {
  return Object.entries(document.paths).flatMap(([path, pathItem]) =>
    HTTP_METHODS.flatMap((method) => {
      const operation = pathItem?.[method]
      return operation ? [{ route: `${method.toUpperCase()} ${path}`, operation }] : []
    }),
  )
}

/**
 * Contrato de la documentación: si alguien agrega una ruta sin documentar, estos tests fallan
 * y dicen cuál es. Ver la sección "Documentación de endpoints" del CLAUDE.md.
 */
describe('documentación OpenAPI (/docs/json)', () => {
  let document: OpenAPIV3.Document
  let operations: DocumentedOperation[]

  beforeAll(async () => {
    const app = await buildTestApp()
    const response = await app.inject({ method: 'GET', url: '/docs/json' })
    document = response.json<OpenAPIV3.Document>()
    operations = listOperations(document)
    await app.close()
  })

  it('documenta cada ruta con tag declarado y summary', () => {
    const declaredTags = new Set(document.tags?.map((tag) => tag.name))

    const undocumented = operations
      .filter(({ operation }) => {
        const hasDeclaredTag = operation.tags?.some((tag) => declaredTags.has(tag)) ?? false
        return !hasDeclaredTag || !operation.summary
      })
      .map(({ route }) => route)

    expect(undocumented).toEqual([])
  })

  // 3xx también cuenta como respuesta exitosa: la vuelta de Google (callback/google) solo
  // responde 302, nunca 2xx (ver specs/auth.md, decisión LIS-17).
  it('documenta la respuesta exitosa de cada ruta', () => {
    const withoutSuccess = operations
      .filter(
        ({ operation }) =>
          !Object.keys(operation.responses).some(
            (code) => code.startsWith('2') || code.startsWith('3'),
          ),
      )
      .map(({ route }) => route)

    expect(withoutSuccess).toEqual([])
  })

  // Las rutas de Better Auth quedan afuera: su 401 en el login significa credenciales inválidas.
  it('marca con la cookie de sesión toda ruta propia que puede responder 401', () => {
    const missingSecurity = operations
      .filter(({ operation }) => !operation.tags?.includes(AUTH_TAG))
      .filter(({ operation }) => '401' in operation.responses)
      .filter(({ operation }) => !operation.security?.some((item) => SESSION_COOKIE_SCHEME in item))
      .map(({ route }) => route)

    expect(missingSecurity).toEqual([])
  })

  it('incluye los endpoints de Better Auth para registrarse e iniciar sesión', () => {
    expect(document.paths).toHaveProperty(['/api/auth/sign-up/email', 'post'])
    expect(document.paths).toHaveProperty(['/api/auth/sign-in/email', 'post'])
    expect(document.paths['/api/auth/get-session']?.get?.security).toEqual([
      { [SESSION_COOKIE_SCHEME]: [] },
    ])
  })

  it('declara la cookie de sesión como esquema de seguridad', () => {
    expect(document.components?.securitySchemes?.[SESSION_COOKIE_SCHEME]).toMatchObject({
      type: 'apiKey',
      in: 'cookie',
    })
  })
})

describe('ruta protegida documentada según la convención', () => {
  it('sale con candado, ejemplos y la forma del error', async () => {
    const app = await buildTestApp()
    app.get(
      '/api/ejemplo',
      {
        preHandler: requireSession,
        schema: {
          tags: ['health'],
          summary: 'Ruta de ejemplo',
          security: sessionSecurity,
          response: {
            200: z.object({ amountCents: amountCentsSchema }),
            401: errorResponseSchema,
          },
        },
      },
      () => ({ amountCents: 150000 }),
    )

    const response = await app.inject({ method: 'GET', url: '/docs/json' })
    const operation = response.json<OpenAPIV3.Document>().paths['/api/ejemplo']?.get

    expect(operation?.security).toEqual(sessionSecurity)
    expect(JSON.stringify(operation?.responses['200'])).toContain('"example":150000')
    expect(JSON.stringify(operation?.responses['401'])).toContain('"example":"UNAUTHORIZED"')
    await app.close()
  })
})
