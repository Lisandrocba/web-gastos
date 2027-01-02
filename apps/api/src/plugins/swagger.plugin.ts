import swagger, { type SwaggerTransformObject } from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import fp from 'fastify-plugin'
import { jsonSchemaTransform } from 'fastify-type-provider-zod'

import { appConfig } from '../config/app.config.ts'
import { SESSION_COOKIE_NAME, SESSION_COOKIE_SCHEME } from '../config/openapi.config.ts'
import {
  AUTH_TAG,
  buildAuthOpenApiDocs,
  type AuthOpenApiDocs,
} from '../modules/auth/auth.openapi.ts'

type SwaggerDocumentObject = Parameters<SwaggerTransformObject>[0]

const API_DESCRIPTION = `API de Web Gastos.

**Cómo probar rutas protegidas:** registrate con \`POST /api/auth/sign-up/email\` o iniciá sesión
con \`POST /api/auth/sign-in/email\` desde esta misma página. El navegador guarda la cookie de
sesión y la manda sola en las siguientes llamadas. Las rutas con candado la necesitan.

El inicio de sesión con Google no se puede probar entero desde "Try it out": la vuelta
(\`callback/google\`) la llama el navegador cuando vuelve de Google, no esta página (ver README,
"Probar la API" > "Inicio de sesión con Google").

Todos los errores tienen la forma \`{ error: { code, message, details? } }\`.

Cada respuesta trae la cabecera \`x-request-id\`; incluila al reportar un error.`

/** Un tag por módulo. Al crear un módulo nuevo, sumarlo acá con su descripción. */
const TAGS = [
  { name: AUTH_TAG, description: 'Registro, login y sesión, con email o Google (Better Auth)' },
  { name: 'health', description: 'Estado de la API' },
  { name: 'users', description: 'Usuario logueado' },
]

/**
 * Documentación OpenAPI en /docs. Cada ruta se documenta sola a partir de su `schema`
 * (Zod + tags, summary, description y security). Las rutas de Better Auth se suman aparte
 * porque viven detrás de un comodín.
 */
export const swaggerPlugin = fp(
  async (app) => {
    const authDocs = await buildAuthOpenApiDocs(app.auth)

    await app.register(swagger, {
      openapi: {
        info: {
          title: appConfig.name,
          version: appConfig.version,
          description: API_DESCRIPTION,
        },
        tags: TAGS,
        components: {
          securitySchemes: {
            [SESSION_COOKIE_SCHEME]: {
              type: 'apiKey',
              in: 'cookie',
              name: SESSION_COOKIE_NAME,
              description:
                'Cookie de sesión que deja `sign-in` o `sign-up`. El navegador la manda sola.',
            },
          },
        },
      },
      transform: jsonSchemaTransform,
      transformObject: (document) => addAuthDocs(document, authDocs),
    })

    await app.register(swaggerUi, {
      routePrefix: appConfig.docsPath,
      uiConfig: { withCredentials: true, persistAuthorization: true },
    })
  },
  { name: 'swagger', dependencies: ['auth'] },
)

function addAuthDocs(document: SwaggerDocumentObject, authDocs: AuthOpenApiDocs) {
  if (!('openapiObject' in document)) {
    return document.swaggerObject
  }

  const { openapiObject } = document
  return {
    ...openapiObject,
    paths: { ...authDocs.paths, ...openapiObject.paths },
    components: {
      ...openapiObject.components,
      schemas: { ...authDocs.schemas, ...openapiObject.components?.schemas },
    },
  }
}
