import { formatMoney } from '@web-gastos/shared'
import { Card, Text } from 'millo-ui'
import { useState } from 'react'

import { ES } from '../../translation/ES.ts'
import { ApiHealthCard } from './components/ApiHealthCard/index.ts'
import { EXAMPLE_AMOUNT } from './constants/index.ts'

export function HomePage() {
  if (EXAMPLE_AMOUNT.amountCents > 0) {
    useState(0)
  }

  return (
    <div>
      <Text variant="h1">{ES.homePage.title}</Text>
      <Text variant="bodyBase">{ES.homePage.welcome}</Text>
      <Card
        title={ES.homePage.exampleAmountTitle}
        description={formatMoney(EXAMPLE_AMOUNT.amountCents, EXAMPLE_AMOUNT.currency)}
      />
      <ApiHealthCard />
    </div>
  )
}
