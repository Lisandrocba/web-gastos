import { ApiError } from '@web-gastos/api-client'

/** Un `x-request-id` de ejemplo, con forma de UUID como el que manda la API. */
export const REQUEST_ID = '11111111-1111-4111-8111-111111111111'

export const NETWORK_ERROR = new ApiError('network', 'No se pudo conectar con el servidor')
export const TIMEOUT_ERROR = new ApiError('timeout', 'El servidor tardó demasiado en responder')
export const INVALID_RESPONSE_ERROR = new ApiError('invalidResponse', 'Respuesta inesperada', {
  status: 200,
  requestId: REQUEST_ID,
})
export const INVALID_RESPONSE_WITHOUT_REQUEST_ID_ERROR = new ApiError(
  'invalidResponse',
  'Respuesta inesperada',
  { status: 200 },
)

export const VALIDATION_ERROR = new ApiError('http', 'Los datos enviados no son válidos', {
  status: 400,
  code: 'VALIDATION_ERROR',
})
export const BAD_REQUEST_WITHOUT_CODE_ERROR = new ApiError('http', 'Bad Request', { status: 400 })
/** Caso límite: un error http sin status (no debería pasar con la API real). */
export const HTTP_ERROR_WITHOUT_STATUS = new ApiError('http', 'Error sin status')
export const UNAUTHORIZED_ERROR = new ApiError('http', 'Tenés que iniciar sesión', {
  status: 401,
  code: 'UNAUTHORIZED',
})
export const FORBIDDEN_ERROR = new ApiError('http', 'Forbidden', { status: 403 })
export const ROUTE_NOT_FOUND_ERROR = new ApiError('http', 'No existe la ruta GET /api/x', {
  status: 404,
  code: 'ROUTE_NOT_FOUND',
})
export const UNKNOWN_BUSINESS_CODE_NOT_FOUND_ERROR = new ApiError('http', 'No encontrado', {
  status: 404,
  code: 'SPACE_NOT_FOUND',
})
export const CONFLICT_ERROR = new ApiError('http', 'Conflict', { status: 409 })
export const TEAPOT_ERROR = new ApiError('http', "I'm a teapot", { status: 418 })

export const SERVER_ERROR = new ApiError('http', 'Ocurrió un error inesperado', {
  status: 500,
  code: 'INTERNAL_SERVER_ERROR',
  requestId: REQUEST_ID,
})
export const SERVER_ERROR_WITHOUT_CODE = new ApiError('http', '', {
  status: 503,
  requestId: REQUEST_ID,
})

export const UNEXPECTED_ERROR = new Error('boom')
