import { z } from 'zod'

/**
 * Forma de todas las respuestas de error de la API (la arma `plugins/error-handler.plugin.ts`).
 * Se usa en `schema.response` para documentar los errores de cada ruta: `401: errorResponseSchema`.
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
