import { z } from 'zod'

export const healthResponseSchema = z
  .object({
    status: z.enum(['ok', 'degraded']).meta({ example: 'ok' }),
    database: z.enum(['up', 'down']).meta({ example: 'up' }),
  })
  .meta({ description: 'Estado de la API y de la base' })
