import { z } from 'zod'

/**
 * Forma de todas las respuestas de error de la API (ver `specs/base-del-front.md`). La arma
 * `plugins/error-handler.plugin.ts` en el back; el cliente HTTP del front la usa para reconocer
 * los errores de negocio por su `code`, sin mostrar nunca el `message` técnico de la API.
 */
export const errorResponseSchema = z
  .object({
    error: z.object({
      code: z
        .string()
        .meta({ description: 'Código estable en MAYÚSCULAS', example: 'UNAUTHORIZED' }),
      message: z.string().meta({
        description: 'Mensaje para mostrar al usuario',
        example: 'Tenés que iniciar sesión',
      }),
      details: z
        .unknown()
        .optional()
        .meta({ description: 'Detalle extra, ej. errores de validación' }),
    }),
  })
  .meta({ description: 'Error' })

export type ErrorResponse = z.infer<typeof errorResponseSchema>
