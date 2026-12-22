import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'
import { EXAMPLE_AMOUNT_FORMATTED } from '../mocks/index.ts'

describe('HomePage', () => {
  it('muestra el título "Web Gastos" como encabezado principal', async () => {
    renderApp('/')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })

    expect(heading).toBeInTheDocument()
  })

  it('muestra el texto de bienvenida', async () => {
    renderApp('/')

    const text = await screen.findByText(
      'La app web está lista para empezar a construir pantallas.',
    )

    expect(text).toBeInTheDocument()
  })

  it('muestra la tarjeta "Monto de ejemplo" con el monto formateado con el paquete compartido', async () => {
    renderApp('/')

    const card = await screen.findByRole('article', { name: 'Monto de ejemplo' })

    // `toHaveTextContent` normaliza el espacio duro a uno común: se compara el texto crudo para
    // no perder la diferencia entre un espacio normal y el espacio duro (U+00A0) de es-AR.
    expect(card.textContent).toContain(EXAMPLE_AMOUNT_FORMATTED)
  })
})
