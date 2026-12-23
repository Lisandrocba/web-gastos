import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'

describe('LoginPage', () => {
  it('muestra el encabezado "Iniciar sesión" y el texto de que está en construcción', async () => {
    renderApp('/login')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })
    const text = screen.getByText('La pantalla para iniciar sesión todavía está en construcción.')

    expect(heading).toBeInTheDocument()
    expect(text).toBeInTheDocument()
  })
})
