import type { Money } from '@web-gastos/shared'
import { DEFAULT_CURRENCY, formatMoney } from '@web-gastos/shared'
import { Card, Text } from 'millo-ui'

/** Monto de ejemplo de la página de inicio (ver `specs/base-del-front.md`). */
const EXAMPLE_AMOUNT: Money = { amountCents: 150000, currency: DEFAULT_CURRENCY }

export function HomePage() {
  return (
    <div>
      <Text variant="h1">Web Gastos</Text>
      <Text variant="bodyBase">La app web está lista para empezar a construir pantallas.</Text>
      <Card
        title="Monto de ejemplo"
        description={formatMoney(EXAMPLE_AMOUNT.amountCents, EXAMPLE_AMOUNT.currency)}
      />
    </div>
  )
}
