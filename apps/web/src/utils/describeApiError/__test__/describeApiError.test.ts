import { describe, expect, it } from 'vitest'

import { describeApiError } from '../describeApiError.ts'
import {
  BAD_REQUEST_WITHOUT_CODE_ERROR,
  CONFLICT_ERROR,
  FORBIDDEN_ERROR,
  HTTP_ERROR_WITHOUT_STATUS,
  INVALID_RESPONSE_ERROR,
  INVALID_RESPONSE_WITHOUT_REQUEST_ID_ERROR,
  NETWORK_ERROR,
  REQUEST_ID,
  ROUTE_NOT_FOUND_ERROR,
  SERVER_ERROR,
  SERVER_ERROR_WITHOUT_CODE,
  TEAPOT_ERROR,
  TIMEOUT_ERROR,
  UNAUTHORIZED_ERROR,
  UNEXPECTED_ERROR,
  UNKNOWN_BUSINESS_CODE_NOT_FOUND_ERROR,
  VALIDATION_ERROR,
} from '../mocks/index.ts'

describe('describeApiError', () => {
  it('un error de red da el mensaje de no pudimos conectarnos, sin código del error', () => {
    const result = describeApiError(NETWORK_ERROR)

    expect(result).toEqual({
      message: 'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('un error de tiempo da el mensaje de tardó demasiado, sin código del error', () => {
    const result = describeApiError(TIMEOUT_ERROR)

    expect(result).toEqual({
      message: 'El servidor tardó demasiado en responder. Intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('una respuesta exitosa inesperada da su mensaje y muestra el código del error', () => {
    const result = describeApiError(INVALID_RESPONSE_ERROR)

    expect(result).toEqual({
      message: 'Recibimos una respuesta inesperada del servidor. Intentá de nuevo en unos minutos.',
      requestIdToShow: REQUEST_ID,
    })
  })

  it('una respuesta inesperada sin x-request-id no muestra código del error', () => {
    const result = describeApiError(INVALID_RESPONSE_WITHOUT_REQUEST_ID_ERROR)

    expect(result.requestIdToShow).toBeNull()
  })

  it('el código VALIDATION_ERROR da el mensaje de datos no válidos, sin código del error', () => {
    const result = describeApiError(VALIDATION_ERROR)

    expect(result).toEqual({
      message: 'Algunos datos no son válidos. Revisalos e intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('un status 400 con otro código o sin código da el mensaje de no pudimos procesar el pedido', () => {
    const result = describeApiError(BAD_REQUEST_WITHOUT_CODE_ERROR)

    expect(result).toEqual({
      message: 'No pudimos procesar el pedido. Revisá los datos e intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('un error http sin status (caso límite) da el mensaje de no pudimos completar el pedido, sin código del error', () => {
    const result = describeApiError(HTTP_ERROR_WITHOUT_STATUS)

    expect(result).toEqual({
      message: 'No pudimos completar el pedido. Intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('un status 401 da el mensaje de tenés que iniciar sesión, sin código del error', () => {
    const result = describeApiError(UNAUTHORIZED_ERROR)

    expect(result).toEqual({
      message: 'Tenés que iniciar sesión para continuar.',
      requestIdToShow: null,
    })
  })

  it('un status 403 da el mensaje de no tenés permiso, sin código del error', () => {
    const result = describeApiError(FORBIDDEN_ERROR)

    expect(result).toEqual({
      message: 'No tenés permiso para hacer esto.',
      requestIdToShow: null,
    })
  })

  it('un status 404 da el mensaje de no encontramos lo que buscabas, sin código del error', () => {
    const result = describeApiError(ROUTE_NOT_FOUND_ERROR)

    expect(result).toEqual({
      message: 'No encontramos lo que buscabas.',
      requestIdToShow: null,
    })
  })

  it('un código de negocio que la web todavía no conoce (SPACE_NOT_FOUND) usa el mensaje de su status (404)', () => {
    const result = describeApiError(UNKNOWN_BUSINESS_CODE_NOT_FOUND_ERROR)

    expect(result.message).toBe('No encontramos lo que buscabas.')
  })

  it('no muestra el mensaje técnico de la API (ROUTE_NOT_FOUND) sino el de la tabla de mensajes', () => {
    const result = describeApiError(ROUTE_NOT_FOUND_ERROR)

    expect(result.message).not.toContain('No existe la ruta')
  })

  it('un status 409 da el mensaje de los datos cambiaron mientras tanto, sin código del error', () => {
    const result = describeApiError(CONFLICT_ERROR)

    expect(result).toEqual({
      message: 'Los datos cambiaron mientras tanto. Actualizá la página e intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('cualquier otro status 4xx (418) da el mensaje de no pudimos completar el pedido', () => {
    const result = describeApiError(TEAPOT_ERROR)

    expect(result).toEqual({
      message: 'No pudimos completar el pedido. Intentá de nuevo.',
      requestIdToShow: null,
    })
  })

  it('un status 5xx (500) da el mensaje de tuvimos un problema en el servidor y muestra el código del error', () => {
    const result = describeApiError(SERVER_ERROR)

    expect(result).toEqual({
      message: 'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      requestIdToShow: REQUEST_ID,
    })
  })

  it('un status 5xx sin código (503) también da el mensaje de 5xx', () => {
    const result = describeApiError(SERVER_ERROR_WITHOUT_CODE)

    expect(result.message).toBe(
      'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
    )
  })

  it('un error que no es de la API (de la propia web) da el mensaje de error inesperado', () => {
    const result = describeApiError(UNEXPECTED_ERROR)

    expect(result).toEqual({
      message: 'Ocurrió un error inesperado. Intentá de nuevo.',
      requestIdToShow: null,
    })
  })
})
