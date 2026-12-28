const PERCENT_FACTOR = 100

/** Convierte una proporción (0.45) en porcentaje entero (45). */
export function toPercentage(ratio: number): number {
  return Math.round(ratio * PERCENT_FACTOR)
}

/** Arma el texto de un porcentaje para mostrar ("45 %"). */
export function formatPercentage(ratio: number): string {
  if (Number.isNaN(ratio)) {
    return '—'
  }

  return `${toPercentage(ratio)} %`
}
