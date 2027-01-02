import type { FastifyInstance } from 'fastify'

import { createAuthController } from './auth.controller.ts'
import { registerAuthRoutes } from './auth.routes.ts'

interface AuthModuleOptions {
  baseUrl: string
  webOrigin: string
}

export async function authModule(app: FastifyInstance, { baseUrl, webOrigin }: AuthModuleOptions) {
  const controller = createAuthController(app.auth, { baseUrl, webOrigin })
  registerAuthRoutes(app, controller)
}

export { AUTH_BASE_PATH, createAuth, getSessionUser } from './auth.service.ts'
export type { Auth, SessionUser } from './auth.types.ts'
