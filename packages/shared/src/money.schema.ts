import { z } from 'zod'

/**
 * Esquema Zod de montos (ver `specs/montos.md`). Separado de `money.ts` (conversión de unidades
 * sin Zod) para no mezclar ambos trabajos. Lo usan el front y el back: el monto suelto lo usan
 * los gastos (que toman la moneda del espacio) y la moneda sola la usa el espacio.
 */

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/

const AMOUNT_NOT_INTEGER_MESSAGE = 'El monto tiene que ser un número entero de centavos'
const AMOUNT_NEGATIVE_MESSAGE = 'El monto no puede ser negativo'
const CURRENCY_FORMAT_MESSAGE =
  'La moneda tiene que ser un código ISO 4217 de 3 letras en mayúsculas (ej. ARS)'

/**
 * Monto en centavos. `z.int()` ya limita al entero seguro de JS y rechaza `NaN`, infinito y
 * texto; `nonnegative` permite el cero (cada funcionalidad endurece lo que necesite, por ejemplo
 * gastos exigirá un monto mayor a cero).
 */
export const amountCentsSchema = z
  .int({ error: AMOUNT_NOT_INTEGER_MESSAGE })
  .nonnegative({ error: AMOUNT_NEGATIVE_MESSAGE })
  .meta({ description: 'Monto en centavos, entero. 150000 = $1.500,00', example: 150000 })

/** Código de moneda con formato ISO 4217 (3 letras mayúsculas), sin lista cerrada de monedas. */
export const currencyCodeSchema = z
  .string()
  .regex(CURRENCY_CODE_PATTERN, { error: CURRENCY_FORMAT_MESSAGE })
  .meta({ description: 'Código de moneda ISO 4217', example: 'ARS' })

/** Par monto + moneda. Ver `specs/montos.md` para la regla completa. */
export const moneySchema = z.object({
  amountCents: amountCentsSchema,
  currency: currencyCodeSchema,
})

export type Money = z.infer<typeof moneySchema>
