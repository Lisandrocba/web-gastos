import { describe, expect, it } from 'vitest'

import { formatMoney, fromCents, toCents } from '../money.ts'

describe('toCents', () => {
  it('convierte unidades a centavos', () => {
    expect(toCents(1234.56)).toBe(123456)
  })

  it('redondea los errores de coma flotante', () => {
    expect(toCents(0.1 + 0.2)).toBe(30)
  })

  it('rechaza valores que no son números finitos', () => {
    expect(() => toCents(Number.NaN)).toThrow(RangeError)
    expect(() => toCents(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})

describe('fromCents', () => {
  it('convierte centavos a unidades', () => {
    expect(fromCents(123456)).toBe(1234.56)
  })

  it('rechaza centavos con decimales', () => {
    expect(() => fromCents(10.5)).toThrow(RangeError)
  })
})

describe('formatMoney', () => {
  it('formatea pesos argentinos por defecto en es-AR', () => {
    expect(formatMoney(123456, 'ARS')).toMatch(/1\.234,56/)
  })
})
