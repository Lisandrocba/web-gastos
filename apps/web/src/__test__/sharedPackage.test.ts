import { moneySchema } from '@web-gastos/shared'
import { describe, expect, it } from 'vitest'

const AMOUNT_NOT_INTEGER_MESSAGE = 'El monto tiene que ser un número entero de centavos'

describe('moneySchema importado desde @web-gastos/shared', () => {
  it('valida un monto correcto', () => {
    const result = moneySchema.safeParse({ amountCents: 150000, currency: 'ARS' })

    expect(result.success).toBe(true)
  })

  it('rechaza un monto con decimales con el mensaje de shared', () => {
    const result = moneySchema.safeParse({ amountCents: 1500.5, currency: 'ARS' })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(AMOUNT_NOT_INTEGER_MESSAGE)
  })
})
