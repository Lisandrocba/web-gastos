import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../helpers/render-app.tsx'

describe('NotFoundPage', () => {
  it('muestra "Página no encontrada" y su texto en una ruta inexistente', async () => {
    renderApp('/no-existe')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' })
    const text = screen.getByText('La dirección que abriste no existe.')

    expect(heading).toBeInTheDocument()
    expect(text).toBeInTheDocument()
  })

  it('el link "Volver al inicio" apunta a /', async () => {
    renderApp('/no-existe')

    const link = await screen.findByRole('link', { name: 'Volver al inicio' })

    expect(link).toHaveAttribute('href', '/')
  })

  it('al hacer clic en "Volver al inicio" muestra la página de inicio sin recargar el documento', async () => {
    const { router } = renderApp('/no-existe')
    const link = await screen.findByRole('link', { name: 'Volver al inicio' })

    fireEvent.click(link)

    const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })
    expect(heading).toBeInTheDocument()
    // El router en memoria cambió de ruta sin pasar por window.location: no hubo recarga.
    expect(router.state.location.pathname).toBe('/')
  })
})
