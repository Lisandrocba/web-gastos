import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import fp from 'fastify-plugin'
import { jsonSchemaTransform } from 'fastify-type-provider-zod'

import { appConfig } from '../config/app.config.ts'

/** Documentación OpenAPI generada a partir de los schemas de Zod de cada ruta. */
export const swaggerPlugin = fp(
  async (app) => {
    await app.register(swagger, {
      openapi: {
        info: { title: appConfig.name, version: appConfig.version },
      },
      transform: jsonSchemaTransform,
    })

    await app.register(swaggerUi, { routePrefix: appConfig.docsPath })
  },
  { name: 'swagger' },
)
