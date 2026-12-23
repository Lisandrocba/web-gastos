/**
 * Tipo de falla que reconoce el cliente HTTP (ver `specs/base-del-front.md`, "Conexión con la
 * API"): `http` es una respuesta de la API con status de error; `network`, que no se pudo
 * conectar; `timeout`, que no respondió a tiempo; `invalidResponse`, una respuesta exitosa que
 * no tiene la forma documentada (o no es JSON).
 */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'invalidResponse'

interface ApiErrorOptions {
  status?: number | null
  code?: string | null
  requestId?: string | null
  details?: unknown
}

/**
 * Único error que lanza `createApiClient`. Agrupa cualquier falla del pedido en una forma
 * estable para que la app la traduzca a un mensaje, sin inspeccionar `fetch` ni el cuerpo de la
 * API en cada pantalla.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null
  readonly code: string | null
  readonly requestId: string | null
  readonly details: unknown

  constructor(kind: ApiErrorKind, message: string, options: ApiErrorOptions = {}) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status ?? null
    this.code = options.code ?? null
    this.requestId = options.requestId ?? null
    this.details = options.details
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
