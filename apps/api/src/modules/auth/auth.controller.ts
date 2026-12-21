import type { FastifyReply, FastifyRequest } from 'fastify'

import { toWebHeaders } from '../../shared/utils/http.utils.ts'
import type { Auth } from './auth.types.ts'

/**
 * Better Auth trabaja con Request/Response estándar de la Web.
 * Este controller traduce la request de Fastify a ese formato y la respuesta de vuelta.
 */
export function createAuthController(auth: Auth, baseUrl: string) {
  async function handle(request: FastifyRequest, reply: FastifyReply) {
    const webRequest = new Request(new URL(request.url, baseUrl), {
      method: request.method,
      headers: toWebHeaders(request.headers),
      body: request.body ? JSON.stringify(request.body) : undefined,
    })

    const webResponse = await auth.handler(webRequest)

    reply.status(webResponse.status)
    webResponse.headers.forEach((value, key) => {
      reply.header(key, value)
    })
    return reply.send(await webResponse.text())
  }

  return { handle }
}

export type AuthController = ReturnType<typeof createAuthController>
