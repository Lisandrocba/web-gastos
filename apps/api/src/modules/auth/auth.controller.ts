import type { FastifyReply, FastifyRequest } from 'fastify'

import { toWebHeaders } from '../../shared/utils/http.utils.ts'
import { toAuthErrorBody } from './auth-errors.ts'
import type { Auth } from './auth.types.ts'

const BAD_REQUEST = 400
const INTERNAL_SERVER_ERROR = 500

/** Fastify arma su propio content-length y content-type al mandar el cuerpo traducido. */
const RESPONSE_HEADERS_TO_DROP = new Set(['content-length', 'content-type'])

/**
 * Better Auth trabaja con Request/Response estándar de la Web. Este controller traduce la
 * request de Fastify a ese formato y la respuesta de vuelta, reemplazando cualquier error por la
 * forma `{ error: { code, message } }` en español de la API (ver specs/auth.md, "Errores").
 */
export function createAuthController(auth: Auth, baseUrl: string) {
  async function handle(request: FastifyRequest, reply: FastifyReply) {
    const webRequest = new Request(new URL(request.url, baseUrl), {
      method: request.method,
      headers: buildAuthHeaders(request),
      body: request.body ? JSON.stringify(request.body) : undefined,
    })

    const webResponse = await auth.handler(webRequest)

    if (webResponse.status >= BAD_REQUEST) {
      return sendAuthError(request, reply, webResponse)
    }

    reply.status(webResponse.status)
    copyResponseHeaders(reply, webResponse.headers)
    return reply.send(await webResponse.text())
  }

  return { handle }
}

export type AuthController = ReturnType<typeof createAuthController>

/**
 * El límite de intentos de Better Auth lee la IP de `x-forwarded-for`; la pisamos con la de la
 * conexión real (`request.ip`) para que no la pueda esquivar quien mande otro valor
 * (ver specs/auth.md, "Límite de intentos").
 */
function buildAuthHeaders(request: FastifyRequest): Headers {
  const headers = toWebHeaders(request.headers)
  headers.set('x-forwarded-for', request.ip)
  return headers
}

async function sendAuthError(request: FastifyRequest, reply: FastifyReply, webResponse: Response) {
  const body = await parseJsonBody(webResponse)

  if (webResponse.status >= INTERNAL_SERVER_ERROR) {
    request.log.error({ status: webResponse.status, body }, 'Error de Better Auth')
  }

  reply.status(webResponse.status)
  copyResponseHeaders(reply, webResponse.headers)
  return reply.send(toAuthErrorBody(webResponse.status, body))
}

function copyResponseHeaders(reply: FastifyReply, headers: Headers) {
  headers.forEach((value, key) => {
    if (RESPONSE_HEADERS_TO_DROP.has(key.toLowerCase())) return
    reply.header(key, value)
  })
}

async function parseJsonBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined

  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
