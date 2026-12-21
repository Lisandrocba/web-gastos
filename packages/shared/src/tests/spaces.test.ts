import { describe, expect, it } from 'vitest'

import { DEFAULT_CURRENCY, MEMBER_ROLES, SPACE_TYPES } from '../spaces.ts'

describe('constantes de espacios', () => {
  it('define los tipos de espacio y los roles acordados', () => {
    expect(SPACE_TYPES).toEqual(['HOME', 'BUSINESS'])
    expect(MEMBER_ROLES).toEqual(['OWNER', 'EDITOR', 'VIEWER'])
  })

  it('usa pesos argentinos como moneda por defecto', () => {
    expect(DEFAULT_CURRENCY).toBe('ARS')
  })
})
