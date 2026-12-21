import type { IncomingHttpHeaders } from 'node:http'

/** Convierte los headers de Node (los que usa Fastify) al objeto Headers estándar de la Web. */
export function toWebHeaders(nodeHeaders: IncomingHttpHeaders): Headers {
  const headers = new Headers()

  for (const [name, value] of Object.entries(nodeHeaders)) {
    if (value === undefined) continue

    const values = Array.isArray(value) ? value : [value]
    for (const item of values) {
      headers.append(name, item)
    }
  }

  return headers
}
