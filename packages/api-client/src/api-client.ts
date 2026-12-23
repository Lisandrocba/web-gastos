import { errorResponseSchema } from '@web-gastos/shared'
import type { ZodType, output } from 'zod'

import { ApiError } from './api-error.ts'

/** Prefijo de todas las rutas de la API. */
export const API_PREFIX = '/api'

/** Cabecera con el identificador único de cada respuesta (ver `specs/base-del-front.md`). */
export const REQUEST_ID_HEADER = 'x-request-id'

/** Tiempo máximo de espera de un pedido antes de tratarlo como "tardó demasiado". */
export const REQUEST_TIMEOUT_MS = 15_000

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
const DEFAULT_METHOD: HttpMethod = 'GET'

export interface ApiClientConfig {
  /** `''` llama en el mismo origen con rutas relativas. */
  baseUrl: string
  /** Por defecto el `fetch` global; los tests pasan uno falso (ver `@web-gastos/api-client/testing`). */
  fetch?: typeof fetch
  /** Por defecto `REQUEST_TIMEOUT_MS`. */
  timeoutMs?: number
}

export interface ApiRequest<TSchema extends ZodType> {
  method?: HttpMethod
  /** Con el prefijo incluido, ej. `${API_PREFIX}/health`. */
  path: string
  /** Valida la respuesta exitosa. */
  schema: TSchema
  body?: unknown
  /** El de TanStack Query, para que pueda cancelar el pedido. */
  signal?: AbortSignal
}

function buildUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, '')}${path}`
}

function buildRequestInit(method: HttpMethod, body: unknown): RequestInit {
  const headers: Record<string, string> = { accept: 'application/json' }
  if (body === undefined) {
    return { method, credentials: 'include', headers }
  }
  // Fastify rechaza un `content-type: application/json` sin cuerpo: solo se manda si hay body.
  headers['content-type'] = 'application/json'
  return { method, credentials: 'include', headers, body: JSON.stringify(body) }
}

interface TimeoutController {
  signal: AbortSignal
  didTimeOut: () => boolean
  cleanup: () => void
}

/**
 * `AbortController` propio que corta a los `timeoutMs` y también aborta si lo hace el `signal`
 * que llega de afuera (el de TanStack Query). No se usan `AbortSignal.timeout`/`.any` para poder
 * probarlo con fake timers y no depender de APIs que un entorno como React Native puede no tener.
 */
function createTimeoutController(timeoutMs: number, outerSignal?: AbortSignal): TimeoutController {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onOuterAbort = () => controller.abort()
  outerSignal?.addEventListener('abort', onOuterAbort)

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup: () => {
      clearTimeout(timeoutId)
      outerSignal?.removeEventListener('abort', onOuterAbort)
    },
  }
}

/**
 * Convierte el motivo por el que `fetch` rechazó en lo que corresponde mostrar: si se cumplió el
 * plazo, un error de tiempo; si canceló quien pidió el pedido (TanStack Query), se relanza tal
 * cual porque no es un error para mostrar; cualquier otro motivo es un fallo de red.
 */
function toRequestFailure(
  error: unknown,
  timeoutController: TimeoutController,
  outerSignal?: AbortSignal,
): unknown {
  if (timeoutController.didTimeOut()) {
    return new ApiError('timeout', 'El servidor tardó demasiado en responder')
  }
  if (outerSignal?.aborted) {
    return error
  }
  return new ApiError('network', 'No se pudo conectar con el servidor')
}

function readRequestId(response: Response): string | null {
  return response.headers.get(REQUEST_ID_HEADER)
}

/** `undefined` si el texto no es JSON válido (incluido un texto vacío). */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

async function parseOkBody<TSchema extends ZodType>(
  response: Response,
  schema: TSchema,
  requestId: string | null,
): Promise<output<TSchema>> {
  const json = parseJson(await response.text())
  const result = json === undefined ? undefined : schema.safeParse(json)

  if (!result?.success) {
    throw new ApiError('invalidResponse', 'Respuesta inesperada del servidor', {
      status: response.status,
      requestId,
    })
  }
  return result.data
}

async function buildHttpError(response: Response, requestId: string | null): Promise<ApiError> {
  const json = parseJson(await response.text())
  const errorBody = json === undefined ? undefined : errorResponseSchema.safeParse(json)

  if (errorBody?.success) {
    const { code, message, details } = errorBody.data.error
    return new ApiError('http', message, { status: response.status, code, requestId, details })
  }
  return new ApiError('http', `La API respondió con el status ${response.status}`, {
    status: response.status,
    requestId,
  })
}

/**
 * Crea el cliente HTTP único de la app: manda las cookies de sesión, corta a los
 * `REQUEST_TIMEOUT_MS`, valida cada respuesta exitosa con su esquema Zod y convierte cualquier
 * falla en un `ApiError`. No lee variables de entorno ni crea nada global: la app arma su propia
 * instancia con la URL que corresponda (ver `specs/base-del-front.md`, "Conexión con la API").
 */
export function createApiClient(config: ApiClientConfig) {
  const fetchImpl = config.fetch ?? fetch
  const timeoutMs = config.timeoutMs ?? REQUEST_TIMEOUT_MS

  async function request<TSchema extends ZodType>({
    method = DEFAULT_METHOD,
    path,
    schema,
    body,
    signal,
  }: ApiRequest<TSchema>): Promise<output<TSchema>> {
    const url = buildUrl(config.baseUrl, path)
    const init = buildRequestInit(method, body)
    const timeoutController = createTimeoutController(timeoutMs, signal)

    let response: Response
    try {
      response = await fetchImpl(url, { ...init, signal: timeoutController.signal })
    } catch (error) {
      throw toRequestFailure(error, timeoutController, signal)
    } finally {
      timeoutController.cleanup()
    }

    const requestId = readRequestId(response)
    if (!response.ok) {
      throw await buildHttpError(response, requestId)
    }
    return parseOkBody(response, schema, requestId)
  }

  return { request }
}

export type ApiClient = ReturnType<typeof createApiClient>
