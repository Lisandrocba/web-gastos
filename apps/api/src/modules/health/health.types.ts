import type { z } from 'zod'

import type { healthResponseSchema } from './health.schema.ts'

export type HealthStatus = z.infer<typeof healthResponseSchema>
