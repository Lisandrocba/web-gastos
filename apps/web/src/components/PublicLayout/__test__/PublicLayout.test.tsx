import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'
import { SAMPLE_AMOUNT_FORMATTED } from '../mocks/index.ts'

describe('PublicLayout', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra "Web Gastos", el titular y la bajada del panel de marca', async () => {
    renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })

    expect(screen.getAllByText('Web Gastos').length).toBeGreaterThan(0)
    expect(
      screen.getByText('Los gastos de tu hogar, claros y en un solo lugar.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Cargá tus movimientos, armá presupuestos y compartí el espacio con quienes viven con vos.',
      ),
    ).toBeInTheDocument()
  })

  it('muestra las tarjetas "Dinero disponible" y "Gastos" con $ 412.350,00', async () => {
    renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })

    const availableCard = screen.getByRole('article', { name: 'Dinero disponible' })
    const expensesCard = screen.getByRole('article', { name: 'Gastos' })

    // Se compara el texto crudo (y no `toHaveTextContent`, que normaliza el espacio duro) para no
    // perder la diferencia entre un espacio normal y el espacio duro (U+00A0) de es-AR.
    expect(availableCard.textContent).toContain(SAMPLE_AMOUNT_FORMATTED)
    expect(expensesCard.textContent).toContain(SAMPLE_AMOUNT_FORMATTED)
  })

  it('muestra "© 2026 Web Gastos" al pie', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28') })
    renderApp('/login')

    const copyright = await screen.findByText('© 2026 Web Gastos')

    expect(copyright).toBeInTheDocument()
  })

  it('la región principal contiene el título "Iniciar sesión" y no hay menú principal ni encabezado de página', async () => {
    renderApp('/login')

    const main = await screen.findByRole('main')

    expect(
      within(main).getByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Menú principal' })).not.toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })

  it('el único título de nivel 1 es "Iniciar sesión"', async () => {
    renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })
})
