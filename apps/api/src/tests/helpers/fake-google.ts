import { randomUUID } from 'node:crypto'

import { vi } from 'vitest'

import type { buildTestApp } from './test-app.ts'

type TestApp = Awaited<ReturnType<typeof buildTestApp>>
type InjectResponse = Awaited<ReturnType<TestApp['inject']>>

export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token'
export const FAKE_GOOGLE_ACCESS_TOKEN = 'fake-google-access-token'
export const STATE_COOKIE_NAME = 'better-auth.state'

const GOOGLE_AUDIENCE = 'google-client-id-de-test'
const ONE_HOUR_IN_SECONDS = 3600

export interface GoogleClaims {
  email: string
  emailVerified?: boolean
  /** `undefined` simula que Google no manda nombre; `''` simula un nombre de solo espacios. */
  name?: string | null
  picture?: string | null
  sub?: string
}

function base64UrlEncode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

/**
 * JWT `header.payload.firma-falsa`: en el flujo con `code`, Better Auth lee el `id_token` con
 * `decodeJwt` (jose) **sin verificar la firma**, porque lo recibe directo del endpoint de tokens
 * de Google por TLS (OIDC lo permite). Por eso alcanza con un token sin firmar: las tres partes
 * tienen que existir y el payload tiene que ser JSON válido en base64url, nada más.
 */
export function buildUnsignedIdToken(claims: GoogleClaims): string {
  const now = Math.floor(Date.now() / 1000)
  const header = base64UrlEncode({ alg: 'RS256', typ: 'JWT' })
  const payload = base64UrlEncode({
    iss: 'https://accounts.google.com',
    aud: GOOGLE_AUDIENCE,
    sub: claims.sub ?? randomUUID(),
    email: claims.email,
    email_verified: claims.emailVerified ?? true,
    name: claims.name ?? '',
    picture: claims.picture ?? null,
    iat: now,
    exp: now + ONE_HOUR_IN_SECONDS,
  })
  return `${header}.${payload}.firma-falsa`
}

interface StubGoogleTokenEndpointOptions {
  /** Si es `true`, el endpoint de tokens responde error: Google rechaza el código. */
  failing?: boolean
}

function requestUrl(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.toString()
  return input.url
}

/**
 * Doble del endpoint de tokens de Google: Better Auth usa `betterFetch`, que toma
 * `globalThis.fetch` en cada llamada (confirmado en `@better-fetch/fetch`). Responde solo a
 * `GOOGLE_TOKEN_ENDPOINT`; cualquier otra URL hace fallar el test, para notar enseguida si
 * Better Auth agrega una llamada nueva. Se restaura con `vi.restoreAllMocks()` en el `afterEach`
 * del archivo que lo usa.
 */
export function stubGoogleTokenEndpoint(
  idToken: string,
  { failing = false }: StubGoogleTokenEndpointOptions = {},
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = requestUrl(input)
    if (!url.startsWith(GOOGLE_TOKEN_ENDPOINT)) {
      throw new Error(`Los tests no salen a internet: intento de fetch a "${url}"`)
    }

    if (failing) {
      return new Response(JSON.stringify({ error: 'invalid_grant' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify({
        access_token: FAKE_GOOGLE_ACCESS_TOKEN,
        id_token: idToken,
        expires_in: ONE_HOUR_IN_SECONDS,
        token_type: 'Bearer',
        scope: 'openid email profile',
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )
  })
}

export interface GoogleSignInStart {
  response: InjectResponse
  url: string
  state: string
  stateCookieHeader: string | undefined
}

/**
 * Arranca el flujo (`POST sign-in/social` con `provider: "google"`) y saca el `state` de la
 * `url` que devuelve y la cookie del flujo de la respuesta.
 */
export async function startGoogleSignIn(
  app: TestApp,
  body: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Promise<GoogleSignInStart> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-in/social',
    headers: { origin: 'http://localhost:5173', ...headers },
    payload: { provider: 'google', ...body },
  })

  const { url } = response.json<{ url: string }>()
  const state = new URL(url).searchParams.get('state') ?? ''
  const stateCookie = response.cookies.find((cookie) => cookie.name === STATE_COOKIE_NAME)

  return {
    response,
    url,
    state,
    stateCookieHeader: stateCookie ? `${stateCookie.name}=${stateCookie.value}` : undefined,
  }
}

interface FinishGoogleSignInOptions {
  query: Record<string, string>
  cookie?: string
}

/** Simula la vuelta de Google: `GET callback/google` con la query y la cookie que se le pasen. */
export function finishGoogleSignIn(
  app: TestApp,
  { query, cookie }: FinishGoogleSignInOptions,
): Promise<InjectResponse> {
  const search = new URLSearchParams(query).toString()
  return app.inject({
    method: 'GET',
    url: `/api/auth/callback/google?${search}`,
    headers: cookie ? { cookie } : {},
  })
}
