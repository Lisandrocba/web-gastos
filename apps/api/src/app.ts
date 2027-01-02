import { randomUUID } from 'node:crypto'

import Fastify, { type FastifyServerOptions } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'

import { appConfig } from './config/app.config.ts'
import { createPrismaClient, type PrismaClient } from './config/database.ts'
import type { Env } from './config/env.ts'
import { authModule } from './modules/auth/index.ts'
import { healthModule } from './modules/health/index.ts'
import { usersModule } from './modules/users/index.ts'
import { authPlugin } from './plugins/auth.plugin.ts'
import { corsPlugin } from './plugins/cors.plugin.ts'
import { errorHandlerPlugin } from './plugins/error-handler.plugin.ts'
import { mailPlugin } from './plugins/mail.plugin.ts'
import { prismaPlugin } from './plugins/prisma.plugin.ts'
import { requestIdPlugin } from './plugins/request-id.plugin.ts'
import { securityHeadersPlugin } from './plugins/security-headers.plugin.ts'
import { swaggerPlugin } from './plugins/swagger.plugin.ts'
import type { MailSender } from './shared/mail/mail-sender.ts'

export interface BuildAppOptions {
  env: Env
  /** Se puede inyectar un cliente propio (por ejemplo, uno falso en los tests). */
  prisma?: PrismaClient
  /** Se puede inyectar un sender propio (por ejemplo, el falso de los tests). */
  mailSender?: MailSender
}

/**
 * Arma la aplicación sin levantar el servidor, así los tests la pueden usar con `app.inject`.
 * El orden importa: primero los plugins de infraestructura, después los módulos con rutas.
 */
export async function buildApp({
  env,
  prisma = createPrismaClient(env.DATABASE_URL),
  mailSender,
}: BuildAppOptions) {
  const app = Fastify({
    logger: buildLoggerOptions(env),
    // El id siempre lo genera la API: ignora el `x-request-id` que mande el cliente.
    genReqId: () => randomUUID(),
  }).withTypeProvider<ZodTypeProvider>()

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // Primero las cabeceras de seguridad y el id de request, para que cubran también los
  // errores y el 404.
  await app.register(securityHeadersPlugin)
  await app.register(requestIdPlugin)
  await app.register(errorHandlerPlugin)
  await app.register(corsPlugin, { env })
  await app.register(prismaPlugin, { prisma })
  await app.register(mailPlugin, { env, mailSender })
  await app.register(authPlugin, { env })
  // Va antes de los módulos para que registre sus rutas, y después de auth porque las documenta.
  if (env.NODE_ENV !== 'production') {
    await app.register(swaggerPlugin)
  }

  await app.register(authModule, {
    prefix: appConfig.apiPrefix,
    baseUrl: env.BETTER_AUTH_URL,
    webOrigin: env.WEB_ORIGIN,
  })
  await app.register(healthModule, { prefix: appConfig.apiPrefix })
  await app.register(usersModule, { prefix: appConfig.apiPrefix })

  return app
}

function buildLoggerOptions(env: Env): FastifyServerOptions['logger'] {
  if (env.NODE_ENV === 'development') {
    return { level: env.LOG_LEVEL, transport: { target: 'pino-pretty' } }
  }
  return { level: env.LOG_LEVEL }
}
