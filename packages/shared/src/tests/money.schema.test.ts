import { describe, expect, it } from 'vitest'

import { amountCentsSchema, currencyCodeSchema, moneySchema, type Money } from '../money.schema.ts'

const AMOUNT_NOT_INTEGER_MESSAGE = 'El monto tiene que ser un número entero de centavos'
const AMOUNT_NEGATIVE_MESSAGE = 'El monto no puede ser negativo'
const CURRENCY_FORMAT_MESSAGE =
  'La moneda tiene que ser un código ISO 4217 de 3 letras en mayúsculas (ej. ARS)'

interface SafeParseResultWithIssues {
  success: boolean
  error?: { issues: { message: string }[] }
}

function firstMessage(result: SafeParseResultWithIssues): string | undefined {
  if (result.success || !result.error) return undefined
  return result.error.issues[0]?.message
}

describe('moneySchema', () => {
  it('acepta un monto válido y conserva los mismos valores', () => {
    const monto: Money = { amountCents: 150000, currency: 'ARS' }

    const result = moneySchema.safeParse(monto)

    expect(result).toMatchObject({ success: true, data: monto })
  })

  it('acepta amountCents en cero', () => {
    const result = moneySchema.safeParse({ amountCents: 0, currency: 'ARS' })

    expect(result.success).toBe(true)
  })

  it('rechaza amountCents con decimales con el mensaje de entero', () => {
    const result = moneySchema.safeParse({ amountCents: 1500.5, currency: 'ARS' })

    expect(result.success).toBe(false)
    expect(firstMessage(result)).toBe(AMOUNT_NOT_INTEGER_MESSAGE)
  })

  it('rechaza amountCents como texto aunque parezca un número', () => {
    const result = moneySchema.safeParse({ amountCents: '150000', currency: 'ARS' })

    expect(result.success).toBe(false)
  })

  it('rechaza amountCents NaN', () => {
    const result = moneySchema.safeParse({ amountCents: Number.NaN, currency: 'ARS' })

    expect(result.success).toBe(false)
  })

  it('rechaza amountCents infinito', () => {
    const result = moneySchema.safeParse({ amountCents: Number.POSITIVE_INFINITY, currency: 'ARS' })

    expect(result.success).toBe(false)
  })

  it('rechaza amountCents null', () => {
    const result = moneySchema.safeParse({ amountCents: null, currency: 'ARS' })

    expect(result.success).toBe(false)
  })

  it('rechaza amountCents negativo con el mensaje de negativo', () => {
    const result = moneySchema.safeParse({ amountCents: -100, currency: 'ARS' })

    expect(result.success).toBe(false)
    expect(firstMessage(result)).toBe(AMOUNT_NEGATIVE_MESSAGE)
  })

  it('acepta amountCents en el máximo entero seguro de JavaScript', () => {
    const result = moneySchema.safeParse({
      amountCents: Number.MAX_SAFE_INTEGER,
      currency: 'ARS',
    })

    expect(result.success).toBe(true)
  })

  it('rechaza amountCents un centavo por encima del máximo entero seguro', () => {
    const result = moneySchema.safeParse({
      amountCents: Number.MAX_SAFE_INTEGER + 1,
      currency: 'ARS',
    })

    expect(result.success).toBe(false)
  })

  it.each(['ars', 'AR', 'ARSS', 'A1S', ''])(
    'rechaza la moneda "%s" con el mensaje de moneda inválida',
    (currency) => {
      const result = moneySchema.safeParse({ amountCents: 150000, currency })

      expect(result.success).toBe(false)
      expect(firstMessage(result)).toBe(CURRENCY_FORMAT_MESSAGE)
    },
  )

  it('acepta una moneda bien formada aunque no exista (sin lista cerrada)', () => {
    const result = moneySchema.safeParse({ amountCents: 150000, currency: 'XYZ' })

    expect(result.success).toBe(true)
  })

  it('rechaza un objeto sin amountCents', () => {
    const result = moneySchema.safeParse({ currency: 'ARS' })

    expect(result.success).toBe(false)
  })

  it('rechaza un objeto sin currency', () => {
    const result = moneySchema.safeParse({ amountCents: 150000 })

    expect(result.success).toBe(false)
  })

  it('rechaza un objeto vacío', () => {
    const result = moneySchema.safeParse({})

    expect(result.success).toBe(false)
  })
})

describe('amountCentsSchema (parte suelta: la usan los gastos sin moneda propia)', () => {
  it('aplica las mismas reglas que dentro del par: acepta un entero válido', () => {
    const result = amountCentsSchema.safeParse(150000)

    expect(result).toMatchObject({ success: true, data: 150000 })
  })

  it('aplica las mismas reglas que dentro del par: rechaza un decimal', () => {
    const result = amountCentsSchema.safeParse(1.5)

    expect(result.success).toBe(false)
    expect(firstMessage(result)).toBe(AMOUNT_NOT_INTEGER_MESSAGE)
  })
})

describe('currencyCodeSchema (parte suelta: la usa la moneda de un espacio)', () => {
  it('aplica las mismas reglas que dentro del par: acepta un código válido', () => {
    const result = currencyCodeSchema.safeParse('USD')

    expect(result).toMatchObject({ success: true, data: 'USD' })
  })

  it('aplica las mismas reglas que dentro del par: rechaza minúsculas', () => {
    const result = currencyCodeSchema.safeParse('usd')

    expect(result.success).toBe(false)
    expect(firstMessage(result)).toBe(CURRENCY_FORMAT_MESSAGE)
  })
})
