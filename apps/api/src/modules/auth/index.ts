import type { FastifyInstance } from 'fastify'

import { createAuthController } from './auth.controller.ts'
import { registerAuthRoutes } from './auth.routes.ts'

interface AuthModuleOptions {
  baseUrl: string
}

export async function authModule(app: FastifyInstance, { baseUrl }: AuthModuleOptions) {
  const controller = createAuthController(app.auth, baseUrl)
  registerAuthRoutes(app, controller)
}

export { AUTH_BASE_PATH, createAuth, getSessionUser } from './auth.service.ts'
export type { Auth, SessionUser } from './auth.types.ts'
