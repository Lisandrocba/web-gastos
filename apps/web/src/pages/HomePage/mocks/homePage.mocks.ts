import {
  createFetchMock,
  jsonResponse,
  networkFailure,
  textResponse,
} from '@web-gastos/api-client/testing'

/**
 * `$ 1.500,00` con el espacio duro (U+00A0) que devuelve `Intl.NumberFormat('es-AR', ...)`, tal
 * como lo pide `specs/base-del-front.md` para 150000 centavos en ARS.
 */
export const EXAMPLE_AMOUNT_FORMATTED = '$ 1.500,00'

/** `x-request-id` de ejemplo, con forma de UUID como el que manda la API. */
export const REQUEST_ID = '33333333-3333-4333-8333-333333333333'

export const HEALTH_OK_BODY = { status: 'ok', database: 'up' } as const
export const HEALTH_DEGRADED_BODY = { status: 'degraded', database: 'down' } as const

function healthOkResponse() {
  return jsonResponse(200, HEALTH_OK_BODY)
}

/** Tarda un instante en responder, para poder ver el indicador de carga del "Reintentar" manual. */
function delayedHealthOkResponse(): Promise<Response> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(jsonResponse(200, HEALTH_OK_BODY)), 10)
  })
}

function serverErrorResponse() {
  return jsonResponse(
    500,
    { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Ocurrió un error inesperado' } },
    { 'x-request-id': REQUEST_ID },
  )
}

function degradedResponse() {
  return jsonResponse(503, HEALTH_DEGRADED_BODY, { 'x-request-id': REQUEST_ID })
}

function serverErrorWithoutBodyResponse() {
  // Como el reenvío de Vite cuando la API está apagada: 500 sin cuerpo JSON.
  return textResponse(500, '', { 'x-request-id': REQUEST_ID })
}

function invalidJsonResponse() {
  // La API real manda x-request-id en toda respuesta, también en esta.
  return textResponse(200, 'esto no es JSON', { 'x-request-id': REQUEST_ID })
}

function missingDatabaseFieldResponse() {
  return jsonResponse(200, { status: 'ok' }, { 'x-request-id': REQUEST_ID })
}

function routeNotFoundResponse() {
  return jsonResponse(404, {
    error: { code: 'ROUTE_NOT_FOUND', message: 'No existe la ruta GET /api/health' },
  })
}

function unauthorizedResponse() {
  return jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'Tenés que iniciar sesión' } })
}

function wrongCredentialsResponse() {
  return jsonResponse(401, {
    error: { code: 'INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos' },
  })
}

/** La API y la base funcionando. */
export const healthOkFetch = () => createFetchMock(healthOkResponse)

/** `500` con forma estándar y `x-request-id`, en los 3 intentos. */
export const serverErrorFetch = () => createFetchMock(serverErrorResponse)

/** `503` con la base caída (la API funciona pero la base no), en los 3 intentos. */
export const degradedFetch = () => createFetchMock(degradedResponse)

/** `500` sin cuerpo JSON, como el reenvío de desarrollo con la API apagada. */
export const serverErrorWithoutBodyFetch = () => createFetchMock(serverErrorWithoutBodyResponse)

/** Falla de red (DNS, sin conexión, CORS, servidor apagado) en los 3 intentos. */
export const networkFailureFetch = () => createFetchMock(networkFailure)

/** `200` con un cuerpo que no es JSON. */
export const invalidJsonFetch = () => createFetchMock(invalidJsonResponse)

/** `200` con JSON válido pero sin el campo `database` (forma inesperada). */
export const missingDatabaseFieldFetch = () => createFetchMock(missingDatabaseFieldResponse)

/** `404` con `ROUTE_NOT_FOUND`: no se reintenta. */
export const routeNotFoundFetch = () => createFetchMock(routeNotFoundResponse)

/** Primer intento `500`, segundo `200`: termina funcionando sin mostrar la alerta. */
export const serverErrorThenOkFetch = () => createFetchMock(serverErrorResponse, healthOkResponse)

/**
 * Primera consulta `200`; la que se repite en segundo plano (y sus reintentos) falla con `500`:
 * para probar que la notificación vuelve a aparecer aunque la tarjeta ya hubiera mostrado datos.
 */
export const healthOkThenServerErrorFetch = () =>
  createFetchMock(healthOkResponse, serverErrorResponse)

/**
 * Tres intentos en error y, al reintentar, `200` (con una demora breve): para probar el botón
 * "Reintentar" y que se vea el indicador de carga antes de que termine de funcionar.
 */
export const serverErrorThenRetryOkFetch = () =>
  createFetchMock(
    serverErrorResponse,
    serverErrorResponse,
    serverErrorResponse,
    delayedHealthOkResponse,
  )

/** `401 UNAUTHORIZED`: sesión vencida, lleva a `/login`. */
export const unauthorizedFetch = () => createFetchMock(unauthorizedResponse)

/** `401` con otro código (ej. login fallido de Better Auth): no es sesión vencida. */
export const wrongCredentialsFetch = () => createFetchMock(wrongCredentialsResponse)
