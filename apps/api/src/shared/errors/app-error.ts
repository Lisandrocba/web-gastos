/**
 * Error de negocio con su código HTTP. Los services lanzan estos errores y el
 * manejador global (plugins/error-handler.plugin.ts) los convierte en la respuesta.
 *
 * `code` es estable y lo puede usar el front; `message` es para mostrar al usuario.
 */
export class AppError extends Error {
  readonly statusCode: number
  readonly code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'La solicitud no es válida', code = 'BAD_REQUEST') {
    super(400, code, message)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Tenés que iniciar sesión', code = 'UNAUTHORIZED') {
    super(401, code, message)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'No tenés permiso para hacer esto', code = 'FORBIDDEN') {
    super(403, code, message)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'No encontramos lo que buscabas', code = 'NOT_FOUND') {
    super(404, code, message)
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Hay un conflicto con el estado actual', code = 'CONFLICT') {
    super(409, code, message)
  }
}
