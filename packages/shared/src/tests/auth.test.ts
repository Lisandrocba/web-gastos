import { describe, expect, it } from 'vitest'

import { findPasswordProblem } from '../auth.ts'

describe('findPasswordProblem', () => {
  it.each(['secreta-123', 'ñandú2024', 'a'.repeat(6) + '12', 'a'.repeat(126) + '12'])(
    'acepta la contraseña válida "%s"',
    (password) => {
      expect(findPasswordProblem(password)).toBeNull()
    },
  )

  it('acepta una contraseña de exactamente 8 caracteres', () => {
    expect(findPasswordProblem('abcdef12')).toBeNull()
  })

  it('acepta una contraseña de exactamente 128 caracteres', () => {
    const password = `${'a'.repeat(126)}12`
    expect(password).toHaveLength(128)
    expect(findPasswordProblem(password)).toBeNull()
  })

  it('devuelve PASSWORD_TOO_SHORT con menos de 8 caracteres', () => {
    expect(findPasswordProblem('abcdef1')).toBe('PASSWORD_TOO_SHORT')
  })

  it('devuelve PASSWORD_TOO_LONG con 129 caracteres', () => {
    const password = `${'a'.repeat(127)}12`
    expect(password).toHaveLength(129)
    expect(findPasswordProblem(password)).toBe('PASSWORD_TOO_LONG')
  })

  it.each(['solamenteletras', '12345678'])(
    'devuelve PASSWORD_TOO_WEAK con "%s" (sin letra o sin número)',
    (password) => {
      expect(findPasswordProblem(password)).toBe('PASSWORD_TOO_WEAK')
    },
  )

  it('informa el largo antes que la composición: "abc" es corta y sin número, pero gana PASSWORD_TOO_SHORT', () => {
    expect(findPasswordProblem('abc')).toBe('PASSWORD_TOO_SHORT')
  })
})
