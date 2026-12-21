import type { FastifyError } from 'fastify'
import fp from 'fastify-plugin'

import { AppError } from '../shared/errors/app-error.ts'

const INTERNAL_SERVER_ERROR = 500

interface ErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

function errorBody(code: string, message: string, details?: unknown): ErrorBody {
  return { error: { code, message, ...(details === undefined ? {} : { details }) } }
}

/**
 * Todas las respuestas de error tienen la misma forma: `{ error: { code, message, details? } }`.
 * Los errores inesperados se loguean y nunca exponen detalles internos al cliente.
 */
export const errorHandlerPlugin = fp(
  async (app) => {
    app.setErrorHandler((error: FastifyError, request, reply) => {
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send(errorBody(error.code, error.message))
      }

      if (error.validation) {
        return reply
          .status(400)
          .send(
            errorBody('VALIDATION_ERROR', 'Los datos enviados no son válidos', error.validation),
          )
      }

      const isClientError =
        error.statusCode !== undefined && error.statusCode < INTERNAL_SERVER_ERROR
      if (isClientError) {
        return reply.status(error.statusCode ?? 400).send(errorBody(error.code, error.message))
      }

      request.log.error({ err: error }, 'Error inesperado')
      return reply
        .status(INTERNAL_SERVER_ERROR)
        .send(errorBody('INTERNAL_SERVER_ERROR', 'Ocurrió un error inesperado'))
    })

    app.setNotFoundHandler((request, reply) => {
      return reply
        .status(404)
        .send(errorBody('ROUTE_NOT_FOUND', `No existe la ruta ${request.method} ${request.url}`))
    })
  },
  { name: 'error-handler' },
)
