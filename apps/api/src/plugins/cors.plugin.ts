import cors from '@fastify/cors'
import fp from 'fastify-plugin'

import type { Env } from '../config/env.ts'

interface CorsPluginOptions {
  env: Env
}

/** Solo el front puede llamar a la API. `credentials` hace falta para las cookies de sesión. */
export const corsPlugin = fp<CorsPluginOptions>(
  async (app, { env }) => {
    await app.register(cors, {
      origin: env.WEB_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  },
  { name: 'cors' },
)
