import { describe, expect, it } from 'vitest'

import { currentUserSchema, type CurrentUser } from '../users.schema.ts'

function buildUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return { id: 'user-1', name: 'Ana Pérez', email: 'ana@example.com', image: null, ...overrides }
}

describe('currentUserSchema', () => {
  it('acepta un usuario con image null', () => {
    const result = currentUserSchema.safeParse(buildUser())

    expect(result).toMatchObject({ success: true, data: buildUser() })
  })

  it('acepta un usuario con una URL de foto', () => {
    const user = buildUser({ image: 'https://example.com/foto.png' })

    const result = currentUserSchema.safeParse(user)

    expect(result).toMatchObject({ success: true, data: user })
  })

  it('descarta campos extra como password: no llegan al resultado', () => {
    const result = currentUserSchema.parse({ ...buildUser(), password: 'secreta-123' })

    expect(result).not.toHaveProperty('password')
    expect(result).toEqual(buildUser())
  })

  it('rechaza un usuario sin email', () => {
    const userWithoutEmail: Record<string, unknown> = buildUser()
    delete userWithoutEmail.email

    const result = currentUserSchema.safeParse(userWithoutEmail)

    expect(result.success).toBe(false)
  })

  it('rechaza un email con formato inválido', () => {
    const result = currentUserSchema.safeParse(buildUser({ email: 'no-es-un-email' }))

    expect(result.success).toBe(false)
  })

  it('rechaza un usuario sin image (no es opcional, tiene que venir null)', () => {
    const userWithoutImage: Record<string, unknown> = buildUser()
    delete userWithoutImage.image

    const result = currentUserSchema.safeParse(userWithoutImage)

    expect(result.success).toBe(false)
  })
})
