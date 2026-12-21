import type { OpenAPIV3 } from 'openapi-types'

import { sessionSecurity } from '../../config/openapi.config.ts'
import { AUTH_BASE_PATH } from './auth.service.ts'
import type { Auth } from './auth.types.ts'

export const AUTH_TAG = 'auth'

type HttpMethod = 'get' | 'post'

interface DocumentedAuthEndpoint {
  path: string
  method: HttpMethod
  summary: string
  requiresSession: boolean
}

/**
 * Endpoints de Better Auth que se muestran en /docs. Son los que hacen falta para probar la API:
 * con `sign-in/email` el navegador guarda la cookie de sesión y las rutas protegidas ya funcionan.
 * Si se habilita otro flujo de Better Auth (verificación de email, reset de contraseña), sumarlo acá.
 */
const DOCUMENTED_AUTH_ENDPOINTS: DocumentedAuthEndpoint[] = [
  {
    path: '/sign-up/email',
    method: 'post',
    summary: 'Registrarse con email y contraseña',
    requiresSession: false,
  },
  {
    path: '/sign-in/email',
    method: 'post',
    summary: 'Iniciar sesión con email y contraseña',
    requiresSession: false,
  },
  {
    path: '/sign-in/social',
    method: 'post',
    summary: 'Iniciar sesión con Google',
    requiresSession: false,
  },
  {
    path: '/get-session',
    method: 'get',
    summary: 'Sesión y usuario actuales',
    requiresSession: true,
  },
  { path: '/sign-out', method: 'post', summary: 'Cerrar sesión', requiresSession: true },
]

export interface AuthOpenApiDocs {
  paths: OpenAPIV3.PathsObject
  schemas: Record<string, OpenAPIV3.SchemaObject>
}

/**
 * Better Auth atiende sus rutas con un comodín (`/api/auth/*`) que Fastify no puede describir.
 * Esta función toma el OpenAPI que genera Better Auth y deja solo los endpoints de
 * DOCUMENTED_AUTH_ENDPOINTS, con la ruta completa, el tag `auth` y la cookie de sesión.
 */
export async function buildAuthOpenApiDocs(auth: Auth): Promise<AuthOpenApiDocs> {
  const generated = (await auth.api.generateOpenAPISchema()) as unknown as OpenAPIV3.Document
  const paths: OpenAPIV3.PathsObject = {}

  for (const endpoint of DOCUMENTED_AUTH_ENDPOINTS) {
    const operation = generated.paths[endpoint.path]?.[endpoint.method]
    if (!operation) {
      continue
    }

    paths[`${AUTH_BASE_PATH}${endpoint.path}`] = {
      [endpoint.method]: {
        ...operation,
        tags: [AUTH_TAG],
        summary: endpoint.summary,
        security: endpoint.requiresSession ? sessionSecurity : [],
      },
    }
  }

  return { paths, schemas: pickSchemaObjects(generated.components?.schemas ?? {}) }
}

function pickSchemaObjects(
  schemas: Record<string, OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject>,
): Record<string, OpenAPIV3.SchemaObject> {
  return Object.fromEntries(
    Object.entries(schemas).filter(
      (entry): entry is [string, OpenAPIV3.SchemaObject] => !('$ref' in entry[1]),
    ),
  )
}
