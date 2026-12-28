import type { Money } from '@web-gastos/shared'
import { DEFAULT_CURRENCY } from '@web-gastos/shared'

/**
 * Montos de ejemplo del panel de marca (ver "Decisiones" de `specs/layout-base.md`): el diseño
 * los muestra sin centavos, pero en la web todos los montos se formatean con centavos.
 */
export const SAMPLE_AVAILABLE: Money = { amountCents: 41235000, currency: DEFAULT_CURRENCY }
export const SAMPLE_EXPENSES: Money = { amountCents: 41235000, currency: DEFAULT_CURRENCY }
