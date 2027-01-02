import { GOOGLE_SIGN_IN_ERROR_CODES } from '@web-gastos/shared'
import type { OpenAPIV3 } from 'openapi-types'
import { z } from 'zod'

import { sessionSecurity } from '../../config/openapi.config.ts'
import { errorResponseSchema } from '../../shared/schemas/error-response.schema.ts'
import { AUTH_BASE_PATH } from './auth.service.ts'
import type { Auth } from './auth.types.ts'

export const AUTH_TAG = 'auth'

type HttpMethod = 'get' | 'post'

interface DocumentedAuthEndpoint {
  path: string
  method: HttpMethod
  summary: string
  requiresSession: boolean
  /** Reglas que no se ven en los schemas (permisos, efectos). Ver CLAUDE.md "Documentación de endpoints". */
  description?: string
  /**
   * Reemplaza las respuestas no 2xx que genera Better Auth por `errorResponseSchema`, una por
   * status, con una descripción en español que lista los `code` posibles.
   */
  errors?: Record<number, string>
}

const ORIGIN_ERRORS_DESCRIPTION =
  'INVALID_ORIGIN, MISSING_OR_NULL_ORIGIN o INVALID_CALLBACK_URL: el origen o el callbackURL no son confiables.'
const CROSS_SITE_ERROR_DESCRIPTION =
  'También CROSS_SITE_NAVIGATION_LOGIN_BLOCKED si un formulario de otro sitio intenta usar este endpoint.'
const RATE_LIMIT_DESCRIPTION =
  'TOO_MANY_REQUESTS: se superó el límite de intentos por IP (solo en producción).'

/**
 * Endpoints de Better Auth que se muestran en /docs. Son los que hacen falta para probar la API:
 * con `sign-in/email` el navegador guarda la cookie de sesión y las rutas protegidas ya funcionan.
 * Si se habilita otro flujo de Better Auth (reset de contraseña, Google), sumarlo acá.
 */
const DOCUMENTED_AUTH_ENDPOINTS: DocumentedAuthEndpoint[] = [
  {
    path: '/sign-up/email',
    method: 'post',
    summary: 'Registrarse con email y contraseña',
    description:
      'Crea la cuenta sin iniciar sesión y manda el mail de verificación. Si el email ya tiene ' +
      'cuenta responde lo mismo, sin crear nada ni mandar mail. Contraseña de 8 a 128 ' +
      'caracteres con al menos una letra y un número; nombre de 1 a 100 (se recortan espacios). ' +
      'En producción, hasta 3 intentos cada 10 segundos por IP.',
    requiresSession: false,
    errors: {
      400:
        'VALIDATION_ERROR (datos faltantes o inválidos), NAME_REQUIRED, NAME_TOO_LONG, ' +
        'PASSWORD_TOO_SHORT, PASSWORD_TOO_LONG o PASSWORD_TOO_WEAK, en ese orden de prioridad.',
      403: `${ORIGIN_ERRORS_DESCRIPTION} ${CROSS_SITE_ERROR_DESCRIPTION}`,
      422:
        'FAILED_TO_CREATE_USER: no se pudo crear la cuenta (por ejemplo, dos registros ' +
        'simultáneos con el mismo email).',
      429: RATE_LIMIT_DESCRIPTION,
    },
  },
  {
    path: '/sign-in/email',
    method: 'post',
    summary: 'Iniciar sesión con email y contraseña',
    description:
      'Con email o contraseña incorrectos responde siempre 401 INVALID_EMAIL_OR_PASSWORD, sin ' +
      'decir cuál de los dos falló. Con la cuenta sin verificar responde 403 ' +
      'EMAIL_NOT_VERIFIED y manda un mail nuevo. En producción, hasta 3 intentos cada 10 ' +
      'segundos por IP.',
    requiresSession: false,
    errors: {
      400: 'VALIDATION_ERROR, INVALID_EMAIL o PASSWORD_TOO_LONG, según el dato inválido.',
      401: 'INVALID_EMAIL_OR_PASSWORD: el email no existe o la contraseña no coincide.',
      403: `EMAIL_NOT_VERIFIED (cuenta sin verificar; se manda un mail nuevo). ${ORIGIN_ERRORS_DESCRIPTION} ${CROSS_SITE_ERROR_DESCRIPTION}`,
      429: RATE_LIMIT_DESCRIPTION,
    },
  },
  {
    path: '/verify-email',
    method: 'get',
    summary: 'Verificar el email con el token del mail',
    description:
      'Lo llama la página /verificar-email de la web. Con un token válido verifica la cuenta e ' +
      'inicia sesión (deja la cookie). Si la cuenta ya estaba verificada, responde éxito sin ' +
      'crear otra sesión. No mandar callbackURL: con él, Better Auth redirige en vez de ' +
      'responder JSON.',
    requiresSession: false,
    errors: {
      400: 'VALIDATION_ERROR: falta el token.',
      401:
        'INVALID_TOKEN (token adulterado), TOKEN_EXPIRED (pasó más de 1 hora) o ' +
        'USER_NOT_FOUND (la cuenta del token ya no existe).',
      429: RATE_LIMIT_DESCRIPTION,
    },
  },
  {
    path: '/send-verification-email',
    method: 'post',
    summary: 'Reenviar el mail de verificación',
    description:
      'Sin sesión responde siempre status: true (tarda al menos medio segundo) y solo manda el ' +
      'mail si la cuenta existe y no está verificada, para no revelar qué emails tienen cuenta. ' +
      'En producción, hasta 3 pedidos cada 60 segundos por IP.',
    requiresSession: false,
    errors: {
      400:
        'VALIDATION_ERROR (falta el email o es inválido), EMAIL_ALREADY_VERIFIED o ' +
        'EMAIL_MISMATCH (estos dos solo con sesión).',
      403: ORIGIN_ERRORS_DESCRIPTION,
      429: 'TOO_MANY_REQUESTS: hasta 3 pedidos cada 60 segundos por IP (solo en producción).',
    },
  },
  {
    path: '/sign-in/social',
    method: 'post',
    summary: 'Iniciar sesión o registrarse con Google',
    description:
      'La web navega a la url que responde; Google vuelve a GET callback/google. Mismo flujo ' +
      'para registrarse y para entrar: si ya hay una cuenta con el email que informa Google, se ' +
      'vincula automáticamente solo si los dos emails (el de la cuenta y el de Google) están ' +
      'verificados; si no, ACCOUNT_NOT_LINKED. callbackURL, errorCallbackURL y ' +
      'newUserCallbackURL son opcionales (por defecto {WEB_ORIGIN}/ y {WEB_ORIGIN}/login) y ' +
      'tienen que ser de WEB_ORIGIN o de la propia API. idToken no se acepta: solo el flujo con ' +
      'redirect. En producción, hasta 3 intentos cada 10 segundos por IP.',
    requiresSession: false,
    errors: {
      400: 'VALIDATION_ERROR: falta provider o algún campo tiene otro tipo.',
      403:
        'INVALID_CALLBACK_URL, INVALID_ERROR_CALLBACK_URL o INVALID_NEW_USER_CALLBACK_URL: ' +
        'callbackURL, errorCallbackURL o newUserCallbackURL de un origen que no es WEB_ORIGIN ' +
        `ni la propia API. ${CROSS_SITE_ERROR_DESCRIPTION}`,
      404:
        'PROVIDER_NOT_FOUND (el proveedor no es "google", o Google no está configurado) o ' +
        'ID_TOKEN_NOT_SUPPORTED (el pedido trae idToken: solo se acepta el flujo con redirect).',
      429: RATE_LIMIT_DESCRIPTION,
    },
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

const ERROR_RESPONSE_SCHEMA = z.toJSONSchema(errorResponseSchema, {
  target: 'openapi-3.0',
}) as unknown as OpenAPIV3.SchemaObject

const GOOGLE_CALLBACK_PATH = `${AUTH_BASE_PATH}/callback/google`

/**
 * Google vuelve acá después de que la persona acepta o cancela el inicio de sesión. Better Auth
 * la oculta de su propio OpenAPI (`HIDE_METADATA`), así que se arma a mano: nunca responde JSON,
 * siempre un `302` (ver specs/auth.md, "Vuelta a la web" y "Errores de la vuelta de Google").
 */
const GOOGLE_CALLBACK_OPERATION: OpenAPIV3.OperationObject = {
  tags: [AUTH_TAG],
  summary: 'Vuelta de Google (la llama el navegador)',
  description:
    'No se llama desde /docs: Google redirige acá. Siempre responde 302, nunca JSON. En éxito, ' +
    'Location es callbackURL (o newUserCallbackURL si la cuenta se acaba de crear) y deja la ' +
    'cookie de sesión. En error, Location es la página de error con uno de estos `code` en ' +
    `?error=: ${GOOGLE_SIGN_IN_ERROR_CODES.join(', ')}.`,
  security: [],
  parameters: [
    {
      name: 'code',
      in: 'query',
      schema: { type: 'string' },
      description: 'Código de autorización que manda Google cuando la persona acepta.',
    },
    {
      name: 'state',
      in: 'query',
      schema: { type: 'string' },
      description:
        'Identifica el flujo iniciado con sign-in/social; se valida contra la cookie del flujo.',
    },
    {
      name: 'error',
      in: 'query',
      schema: { type: 'string' },
      description:
        'Código que manda Google cuando la persona cancela o niega el permiso (por ejemplo, access_denied).',
    },
  ],
  responses: {
    '302': {
      description:
        'Redirect a la web: la cookie de sesión en éxito, o ?error=<CODE> en error (ver la ' +
        'lista de `code` en la descripción).',
      headers: {
        Location: {
          schema: { type: 'string' },
          description:
            'callbackURL/newUserCallbackURL en éxito; página de error con ?error=<CODE> en error.',
        },
      },
    },
  },
}

/**
 * Better Auth atiende sus rutas con un comodín (`/api/auth/*`) que Fastify no puede describir.
 * Esta función toma el OpenAPI que genera Better Auth y deja solo los endpoints de
 * DOCUMENTED_AUTH_ENDPOINTS, con la ruta completa, el tag `auth`, la cookie de sesión y, para
 * los que lo declaran, sus errores propios con la forma de la API. El callback de Google se suma
 * a mano porque Better Auth no lo genera.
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
      [endpoint.method]: buildOperation(operation, endpoint),
    }
  }

  paths[GOOGLE_CALLBACK_PATH] = { get: GOOGLE_CALLBACK_OPERATION }

  return { paths, schemas: pickSchemaObjects(generated.components?.schemas ?? {}) }
}

function buildOperation(
  operation: OpenAPIV3.OperationObject,
  endpoint: DocumentedAuthEndpoint,
): OpenAPIV3.OperationObject {
  return {
    ...operation,
    ...(endpoint.errors ? { responses: buildResponses(operation.responses, endpoint.errors) } : {}),
    tags: [AUTH_TAG],
    summary: endpoint.summary,
    ...(endpoint.description ? { description: endpoint.description } : {}),
    security: endpoint.requiresSession ? sessionSecurity : [],
  }
}

/** Conserva las respuestas exitosas de Better Auth y reemplaza el resto por `errorResponseSchema`. */
function buildResponses(
  responses: OpenAPIV3.ResponsesObject,
  errors: Record<number, string>,
): OpenAPIV3.ResponsesObject {
  const successResponses = Object.fromEntries(
    Object.entries(responses).filter(([status]) => status.startsWith('2')),
  )
  const errorResponses = Object.fromEntries(
    Object.entries(errors).map(([status, description]) => [
      status,
      { description, content: { 'application/json': { schema: ERROR_RESPONSE_SCHEMA } } },
    ]),
  )

  return { ...successResponses, ...errorResponses }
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
