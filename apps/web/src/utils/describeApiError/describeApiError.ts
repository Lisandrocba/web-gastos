import type { ApiError } from '@web-gastos/api-client'
import { isApiError } from '@web-gastos/api-client'

import { ES } from '../../translation/ES.ts'
import { HTTP_STATUS } from './constants/index.ts'

export interface DescribedApiError {
  message: string
  requestIdToShow: string | null
}

const BY_CODE: Record<string, string> = ES.apiErrors.byCode

function describeByStatus(status: number): string {
  if (status === HTTP_STATUS.BAD_REQUEST) return ES.apiErrors.byStatus[400]
  if (status === HTTP_STATUS.UNAUTHORIZED) return ES.apiErrors.byStatus[401]
  if (status === HTTP_STATUS.FORBIDDEN) return ES.apiErrors.byStatus[403]
  if (status === HTTP_STATUS.NOT_FOUND) return ES.apiErrors.byStatus[404]
  if (status === HTTP_STATUS.CONFLICT) return ES.apiErrors.byStatus[409]
  if (status >= HTTP_STATUS.INTERNAL_SERVER_ERROR) return ES.apiErrors.serverError
  return ES.apiErrors.otherClientError
}

/** Un código de negocio conocido manda sobre el mensaje de su status; si no lo conoce, usa el status. */
function describeHttpError(error: ApiError): string {
  const byCodeMessage = error.code ? BY_CODE[error.code] : undefined
  return byCodeMessage ?? describeByStatus(error.status ?? 0)
}

function describeErrorMessage(error: ApiError): string {
  if (error.kind === 'network') return ES.apiErrors.network
  if (error.kind === 'timeout') return ES.apiErrors.timeout
  if (error.kind === 'invalidResponse') return ES.apiErrors.invalidResponse
  return describeHttpError(error)
}

/** Se muestra el código del error solo cuando sirve para buscarlo en los logs: 5xx e inesperada. */
function showsRequestId(error: ApiError): boolean {
  if (error.kind === 'invalidResponse') return true
  return error.kind === 'http' && (error.status ?? 0) >= HTTP_STATUS.INTERNAL_SERVER_ERROR
}

/**
 * Traduce cualquier error al mensaje de la tabla "Mensajes de error" de
 * `specs/base-del-front.md`: nunca el mensaje técnico que manda la API. Lo que no es un
 * `ApiError` (un error de la propia web) usa el mensaje "inesperado".
 */
export function describeApiError(error: unknown): DescribedApiError {
  if (!isApiError(error)) {
    return { message: ES.apiErrors.unexpected, requestIdToShow: null }
  }

  return {
    message: describeErrorMessage(error),
    requestIdToShow: showsRequestId(error) ? error.requestId : null,
  }
}
