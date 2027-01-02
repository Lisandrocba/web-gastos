import fp from 'fastify-plugin'

import type { Env } from '../config/env.ts'
import { createAuth } from '../modules/auth/auth.service.ts'

interface AuthPluginOptions {
  env: Env
}

/** Crea la instancia de Better Auth y la deja disponible como `app.auth`. */
export const authPlugin = fp<AuthPluginOptions>(
  async (app, { env }) => {
    app.decorate(
      'auth',
      createAuth({ prisma: app.prisma, env, mailSender: app.mailSender, logger: app.log }),
    )
    app.decorateRequest('user', null)
  },
  { name: 'auth', dependencies: ['prisma', 'mail'] },
)
