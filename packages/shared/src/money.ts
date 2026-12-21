/**
 * Los montos se guardan siempre como enteros en centavos para no perder precisión.
 * Estas funciones son el único lugar donde se convierte entre centavos y unidades.
 */

const CENTS_PER_UNIT = 100

export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new RangeError(`El monto no es un número válido: ${amount}`)
  }
  return Math.round(amount * CENTS_PER_UNIT)
}

export function fromCents(cents: number): number {
  if (!Number.isInteger(cents)) {
    throw new RangeError(`Los centavos tienen que ser un entero: ${cents}`)
  }
  return cents / CENTS_PER_UNIT
}

export function formatMoney(cents: number, currency: string, locale = 'es-AR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(fromCents(cents))
}
