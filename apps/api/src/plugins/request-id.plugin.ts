import fp from 'fastify-plugin'

/** Cabecera donde viaja el identificador de la request (ver `specs/base-del-back.md`). */
export const REQUEST_ID_HEADER = 'x-request-id'

/**
 * Copia el id de la request (un UUID generado por `genReqId` en `app.ts`) a la cabecera de la
 * respuesta, así quien reporta un error puede buscarlo en los logs. El id del cliente se ignora:
 * `genReqId` nunca lee `x-request-id` de la request entrante.
 */
export const requestIdPlugin = fp(
  async (app) => {
    app.addHook('onRequest', (request, reply, done) => {
      reply.header(REQUEST_ID_HEADER, request.id)
      done()
    })
  },
  { name: 'request-id' },
)
