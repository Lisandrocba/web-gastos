import { z } from 'zod'

const MIN_SECRET_LENGTH = 32

/** Variables que solo son obligatorias en producción (ver `requireInProduction`). */
const PRODUCTION_ONLY_VARIABLES = [
  'RESEND_API_KEY',
  'MAIL_FROM',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
] as const

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_URL: z.url(),

  BETTER_AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH),
  BETTER_AUTH_URL: z.url(),
  WEB_ORIGIN: z.url(),

  // Solo en producción (ver PRODUCTION_ONLY_VARIABLES): fuera de ella, sin estas dos, el inicio
  // con Google responde 404 PROVIDER_NOT_FOUND (ver modules/auth/google-provider.ts).
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Solo en producción: fuera de ella los mails van al log (ver `config/mail.ts`).
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

const envSchemaWithProductionRules = envSchema.superRefine(requireInProduction)

/**
 * Valida las variables de entorno al arrancar. Si falta algo o tiene un formato
 * inválido, la app no levanta y el error dice exactamente qué variable revisar.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const withoutEmptyValues = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ''),
  )
  const result = envSchemaWithProductionRules.safeParse(withoutEmptyValues)

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Variables de entorno inválidas:\n${problems}`)
  }

  return result.data
}

/**
 * En producción hace falta un proveedor de mails real (`RESEND_API_KEY`, `MAIL_FROM`) y las
 * credenciales de Google (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), ver
 * `PRODUCTION_ONLY_VARIABLES`.
 */
function requireInProduction(env: Env, ctx: z.core.$RefinementCtx<Env>) {
  if (env.NODE_ENV !== 'production') return

  for (const variable of PRODUCTION_ONLY_VARIABLES) {
    if (env[variable]) continue

    ctx.addIssue({
      code: 'custom',
      path: [variable],
      message: 'obligatoria en producción',
    })
  }
}
