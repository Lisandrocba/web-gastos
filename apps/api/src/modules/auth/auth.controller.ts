import type { FastifyReply, FastifyRequest } from 'fastify'

import { GOOGLE_SIGN_IN_ERROR_WEB_PATH } from '../../config/auth.config.ts'
import { toWebHeaders } from '../../shared/utils/http.utils.ts'
import { toAuthErrorBody } from './auth-errors.ts'
import { AUTH_BASE_PATH } from './auth.service.ts'
import type { Auth } from './auth.types.ts'
import { toWebGoogleRedirect } from './google-sign-in-errors.ts'

const BAD_REQUEST = 400
const INTERNAL_SERVER_ERROR = 500
const FOUND = 302
const GOOGLE_CALLBACK_FAILURE_ERROR_CODE = 'GOOGLE_SIGN_IN_FAILED'

/** Fastify arma su propio content-length y content-type al mandar el cuerpo traducido. */
const RESPONSE_HEADERS_TO_DROP = new Set(['content-length', 'content-type'])

export interface AuthControllerOptions {
  baseUrl: string
  webOrigin: string
}

/**
 * Better Auth trabaja con Request/Response estándar de la Web. Este controller traduce la
 * request de Fastify a ese formato y la respuesta de vuelta, reemplazando cualquier error por la
 * forma `{ error: { code, message } }` en español de la API (ver specs/auth.md, "Errores"). La
 * vuelta de Google (LIS-17) es la única excepción: nunca responde JSON, siempre un redirect.
 */
export function createAuthController(auth: Auth, { baseUrl, webOrigin }: AuthControllerOptions) {
  async function handle(request: FastifyRequest, reply: FastifyReply) {
    const webRequest = new Request(new URL(request.url, baseUrl), {
      method: request.method,
      headers: buildAuthHeaders(request),
      body: request.body ? JSON.stringify(request.body) : undefined,
    })

    const webResponse = await auth.handler(webRequest)

    if (isGoogleCallbackRequest(request)) {
      return sendGoogleCallbackResponse(request, reply, webResponse, webOrigin)
    }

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

const GOOGLE_CALLBACK_PATH = `${AUTH_BASE_PATH}/callback/google`

function isGoogleCallbackRequest(request: FastifyRequest): boolean {
  return request.method === 'GET' && request.url.startsWith(GOOGLE_CALLBACK_PATH)
}

/**
 * La vuelta de Google nunca responde JSON (ver specs/auth.md, "Vuelta a la web"): un éxito o un
 * error ya armado por Better Auth es siempre un redirect, que se reescribe con
 * `toWebGoogleRedirect`; una falla inesperada (≥ 400, por ejemplo Better Auth devolviendo JSON en
 * vez de redirigir) se convierte igual en un redirect a la página de error, sin copiar
 * cabeceras ni exponer el detalle.
 */
async function sendGoogleCallbackResponse(
  request: FastifyRequest,
  reply: FastifyReply,
  webResponse: Response,
  webOrigin: string,
) {
  if (webResponse.status >= BAD_REQUEST) {
    request.log.error(
      { status: webResponse.status, body: await parseJsonBody(webResponse) },
      'La vuelta de Google respondió un error inesperado',
    )
    const errorUrl = `${webOrigin}${GOOGLE_SIGN_IN_ERROR_WEB_PATH}?error=${GOOGLE_CALLBACK_FAILURE_ERROR_CODE}`
    return reply.redirect(errorUrl, FOUND)
  }

  reply.status(webResponse.status)
  copyResponseHeaders(reply, webResponse.headers)

  const location = webResponse.headers.get('location')
  if (location) {
    const { location: webLocation, originalErrorCode } = toWebGoogleRedirect(location)
    if (originalErrorCode) {
      request.log.warn({ originalErrorCode }, 'La vuelta de Google terminó en error')
    }
    reply.header('location', webLocation)
  }

  return reply.send(await webResponse.text())
}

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
