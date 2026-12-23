/**
 * Utilidades para simular `fetch` en los tests del cliente HTTP y de quien lo consuma, sin MSW
 * (ver `docs/adr/0013-paquete-api-client.md`): el cliente recibe `fetch` por parámetro, así que
 * alcanza con devolver `Response` estándar.
 */

type FetchResponder = (...args: Parameters<typeof fetch>) => Promise<Response> | Response

/**
 * Arma un `fetch` falso que devuelve, en orden, lo que da cada responder; si se lo llama más
 * veces que responders tiene, repite el último (para simular que los reintentos agotan sin tener
 * que listar la misma respuesta tres veces).
 */
export function createFetchMock(first: FetchResponder, ...rest: FetchResponder[]): typeof fetch {
  const responders = [first, ...rest]
  let callCount = 0

  return async (...args: Parameters<typeof fetch>) => {
    const lastIndex = responders.length - 1
    const responder = responders[Math.min(callCount, lastIndex)] ?? first
    callCount += 1
    return responder(...args)
  }
}

export function jsonResponse(status: number, body: unknown, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

export function textResponse(status: number, body = '', headers: HeadersInit = {}): Response {
  return new Response(body, { status, headers: { 'content-type': 'text/plain', ...headers } })
}

/** Simula que no se pudo conectar (sin conexión, DNS, CORS, servidor apagado). */
export function networkFailure(): Promise<Response> {
  return Promise.reject(new TypeError('Failed to fetch'))
}

/**
 * Pedido que nunca resuelve por su cuenta, para simular el estado "cargando". Si se aborta el
 * `signal` (por el timeout del cliente o porque TanStack Query canceló el pedido), rechaza como
 * lo haría `fetch`.
 */
export function pendingResponse(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    })
  })
}
