import { z } from 'zod'

/**
 * Esquema de la respuesta de `GET /api/health` (ver `specs/base-del-front.md`). La API lo usa
 * para documentar la ruta en `/docs` y el cliente HTTP del front para validar la respuesta antes
 * de mostrar los datos.
 */
export const healthResponseSchema = z
  .object({
    status: z.enum(['ok', 'degraded']).meta({ example: 'ok' }),
    database: z.enum(['up', 'down']).meta({ example: 'up' }),
  })
  .meta({ description: 'Estado de la API y de la base' })

export type HealthStatus = z.infer<typeof healthResponseSchema>
