import type { FastifyReply, FastifyRequest } from 'fastify'
import { describe, expect, it, vi } from 'vitest'

import { createUsersController } from '../../modules/users/users.controller.ts'

function buildReply() {
  return { send: vi.fn() } as unknown as FastifyReply
}

describe('createUsersController (defensa extra: requireSession ya garantiza request.user)', () => {
  it('lanza UnauthorizedError si por algún motivo no hay usuario en la request', async () => {
    const controller = createUsersController()
    const request = { user: null } as unknown as FastifyRequest

    await expect(controller.getMe(request, buildReply())).rejects.toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
    })
  })
})
