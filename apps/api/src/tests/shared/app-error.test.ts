import { describe, expect, it } from 'vitest'

import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors/app-error.ts'

describe('errores de negocio', () => {
  it.each([
    [new BadRequestError(), 400, 'BAD_REQUEST'],
    [new UnauthorizedError(), 401, 'UNAUTHORIZED'],
    [new ForbiddenError(), 403, 'FORBIDDEN'],
    [new NotFoundError(), 404, 'NOT_FOUND'],
    [new ConflictError(), 409, 'CONFLICT'],
  ])('%o tiene status %i y código %s', (error, statusCode, code) => {
    expect(error).toBeInstanceOf(AppError)
    expect(error.statusCode).toBe(statusCode)
    expect(error.code).toBe(code)
    expect(error.message).not.toBe('')
  })

  it('acepta un mensaje y un código propios', () => {
    const error = new ForbiddenError('Solo el dueño puede invitar', 'ONLY_OWNER_CAN_INVITE')

    expect(error.message).toBe('Solo el dueño puede invitar')
    expect(error.code).toBe('ONLY_OWNER_CAN_INVITE')
  })
})
