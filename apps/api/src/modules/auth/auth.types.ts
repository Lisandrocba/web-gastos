import type { createAuth } from './auth.service.ts'

export type Auth = ReturnType<typeof createAuth>

export type SessionUser = Auth['$Infer']['Session']['user']
