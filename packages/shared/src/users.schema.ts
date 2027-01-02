import { z } from 'zod'

/**
 * Datos básicos del usuario de la sesión ("quién soy", ver `specs/auth.md`). Lo usa
 * `GET /api/users/me`; el perfil completo llega con LIS-20.
 */
export const currentUserSchema = z
  .object({
    id: z.string().meta({ description: 'Id del usuario', example: 'hHc1yT2jP0o9kJ3nV8qWm' }),
    name: z.string().meta({ example: 'Ana Pérez' }),
    email: z.email().meta({ example: 'ana@example.com' }),
    image: z.string().nullable().meta({ description: 'URL de la foto; null si no tiene' }),
  })
  .meta({ description: 'Usuario de la sesión' })

export type CurrentUser = z.infer<typeof currentUserSchema>
