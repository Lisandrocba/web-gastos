import helmet from '@fastify/helmet'
import fp from 'fastify-plugin'

/**
 * Cabeceras de seguridad recomendadas por OWASP (ver `specs/base-del-back.md`), con los defaults
 * de `@fastify/helmet`: ya son compatibles con el Swagger UI de `/docs` (scripts externos y
 * estilos inline permitidos), así que no hace falta una política de contenido a medida.
 * Va primero en `buildApp` para que sus hooks cubran también el 404 y los errores.
 */
export const securityHeadersPlugin = fp(
  async (app) => {
    await app.register(helmet)
  },
  { name: 'security-headers' },
)
