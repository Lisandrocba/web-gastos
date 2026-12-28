import { formatMoney } from '@web-gastos/shared'
import { Card, Text } from 'millo-ui'

import { ES } from '../../../../translation/ES.ts'
import { SAMPLE_AVAILABLE, SAMPLE_EXPENSES } from '../../constants/index.ts'
import styles from './BrandPanel.module.css'

/**
 * Panel de marca del layout público: solo se ve en escritorio (oculto por CSS por debajo de
 * 1024 px, ver `BrandPanel.module.css`). Ninguno de sus textos es un título: el `h1` es el de la
 * pantalla.
 */
export function BrandPanel() {
  const year = new Date().getFullYear()

  return (
    <div className={styles.brandPanel}>
      <Text variant="h5" as="p" className={styles.brand}>
        {ES.publicLayout.brand}
      </Text>
      <div className={styles.pitch}>
        <Text variant="h2" as="p">
          {ES.publicLayout.headline}
        </Text>
        <Text variant="bodyBase">{ES.publicLayout.subheadline}</Text>
        <div className={styles.cards}>
          <Card
            title={ES.publicLayout.availableTitle}
            description={formatMoney(SAMPLE_AVAILABLE.amountCents, SAMPLE_AVAILABLE.currency)}
          />
          <Card
            title={ES.publicLayout.expensesTitle}
            description={formatMoney(SAMPLE_EXPENSES.amountCents, SAMPLE_EXPENSES.currency)}
          />
        </div>
      </div>
      <Text variant="bodySm">{ES.publicLayout.copyright(year)}</Text>
    </div>
  )
}
